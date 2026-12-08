import { db } from "../../../config/database.js";

const buildFilters = (search, case_id, user_id, work_areas, filterWorkAreaId, status, dateFrom, dateTo) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push(`(cases.case_number LIKE ? OR cases.reporter_name LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`);
  }

  if (case_id) {
    conditions.push(`cases.id = ?`);
    params.push(case_id);
  }

  if (work_areas && work_areas.length > 0) {
    const placeholders = work_areas.map(() => "?").join(",");
    conditions.push(`(cases.user_id = ? OR cities.work_area_id IN (${placeholders}))`);
    params.push(user_id, ...work_areas);
  } else {
    conditions.push(`cases.user_id = ?`);
    params.push(user_id);
  }

  // Filter tambahan buat tampilan "Jadwal Sidang" (work_area/status/rentang tanggal)
  if (filterWorkAreaId) {
    conditions.push(`cities.work_area_id = ?`);
    params.push(filterWorkAreaId);
  }

  if (status) {
    conditions.push(`courts.status = ?`);
    params.push(status);
  }

  if (dateFrom) {
    conditions.push(`courts.date >= ?`);
    params.push(dateFrom);
  }

  if (dateTo) {
    conditions.push(`courts.date <= ?`);
    params.push(dateTo);
  }

  return { conditions, params };
};


// Petugas sidang disimpan di court_officers: satu baris per sidang dan petugas (Chair = ketua, Member = anggota, Clerk = panitera)
const ROLE_ORDER = { Government: 0, Consumer: 1, Business: 2, Clerk: 3 };
const byRoleThenName = (a, b) => (ROLE_ORDER[a.role] ?? 9) - (ROLE_ORDER[b.role] ?? 9) || String(a.name).localeCompare(String(b.name));

// Urutan majelis seperti formulir: ketua, unsur konsumen, unsur pelaku usaha, lalu anggota tambahan
const orderPanel = (rows) => {
  const chair = rows.find((r) => r.duty === "Chair") || null;
  const members = rows.filter((r) => r.duty === "Member").sort(byRoleThenName);
  const take = (role) => {
    const i = members.findIndex((m) => m.role === role);
    return i >= 0 ? members.splice(i, 1)[0] : null;
  };
  const consumer = take("Consumer");
  const business = take("Business");
  const slots = [chair, consumer, business, ...members];
  while (slots.length > 0 && slots[slots.length - 1] === null) slots.pop();
  return slots;
};

// Tambahkan petugas ke baris sidang; panel_members dan clerk_name tetap diisi biar tampilan detail sidang nggak berubah
export const attachOfficers = async (input) => {
  const rows = Array.isArray(input) ? input : input ? [input] : [];
  if (rows.length === 0) return input;
  const [list] = await db.query(
    `SELECT co.court_id, co.officer_id, co.duty, o.name, o.role, o.email, o.is_active
     FROM court_officers co JOIN officers o ON o.id = co.officer_id
     WHERE co.court_id IN (?)`,
    [rows.map((r) => r.id)]
  );
  const byCourt = new Map();
  for (const x of list) {
    if (!byCourt.has(x.court_id)) byCourt.set(x.court_id, []);
    byCourt.get(x.court_id).push(x);
  }
  for (const row of rows) {
    const items = byCourt.get(row.id) || [];
    const slots = orderPanel(items);
    const clerk = items.find((x) => x.duty === "Clerk") || null;
    const panel = slots.filter(Boolean);
    row.panel_officer_ids = slots.map((x) => (x ? x.officer_id : ""));
    row.clerk_officer_id = clerk ? clerk.officer_id : null;
    row.panel_members = panel.length > 0 ? panel.map((x) => x.name).join("\n") : null;
    row.clerk_name = clerk ? clerk.name : null;
    row.officers = [...panel, ...(clerk ? [clerk] : [])].map((x) => ({
      id: x.officer_id, name: x.name, role: x.role, email: x.email, duty: x.duty, is_active: x.is_active,
    }));
  }
  return input;
};

// Ganti petugas sidang; undefined = tidak diubah, array kosong atau null = dikosongkan
export const replaceOfficers = async (court_id, { panel, clerk }) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    if (panel !== undefined) {
      await conn.query("DELETE FROM court_officers WHERE court_id = ? AND duty IN ('Chair', 'Member')", [court_id]);
      for (const [i, officerId] of (panel || []).entries()) {
        await conn.query("INSERT INTO court_officers (id, court_id, officer_id, duty) VALUES (UUID(), ?, ?, ?)", [court_id, officerId, i === 0 ? "Chair" : "Member"]);
      }
    }
    if (clerk !== undefined) {
      await conn.query("DELETE FROM court_officers WHERE court_id = ? AND duty = 'Clerk'", [court_id]);
      if (clerk) {
        await conn.query("INSERT INTO court_officers (id, court_id, officer_id, duty) VALUES (UUID(), ?, ?, 'Clerk')", [court_id, clerk]);
      }
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

// Petugas sidang sebelumnya pada perkara yang sama (majelis yang menangani satu perkara umumnya sama pada setiap sidang).
const copyOfficersFromPrevious = async (court_id, case_id, { copyPanel, copyClerk }) => {
  if (!copyPanel && !copyClerk) return;
  const [[previous]] = await db.query(
    `SELECT c.id FROM courts c
     WHERE c.case_id = ? AND c.id <> ? AND EXISTS (SELECT 1 FROM court_officers co WHERE co.court_id = c.id)
     ORDER BY c.created_at DESC, c.id DESC LIMIT 1`,
    [case_id, court_id]
  );
  if (!previous) return;
  const duties = [...(copyPanel ? ["'Chair'", "'Member'"] : []), ...(copyClerk ? ["'Clerk'"] : [])].join(", ");
  await db.query(
    `INSERT INTO court_officers (id, court_id, officer_id, duty)
     SELECT UUID(), ?, officer_id, duty FROM court_officers WHERE court_id = ? AND duty IN (${duties})`,
    [court_id, previous.id]
  );
};

export const getOfficerIdsInUse = async (court_id) => {
  const [rows] = await db.query("SELECT officer_id FROM court_officers WHERE court_id = ?", [court_id]);
  return rows.map((r) => r.officer_id);
};

export const getAll = async (limit, offset, search, case_id, user_id, work_areas, filterWorkAreaId, status, dateFrom, dateTo) => {
  let query = `
    SELECT courts.*, cases.case_number AS case_number, cases.reporter_name AS reporter_name, cities.name AS city_name, cities.work_area_id AS work_area_id, work_areas.name AS work_area_name
    FROM courts
    JOIN cases ON cases.id = courts.case_id
    JOIN cities ON cities.id = cases.city_id
    LEFT JOIN work_areas ON work_areas.id = cities.work_area_id
  `;

  const { conditions, params } = buildFilters(search, case_id, user_id, work_areas, filterWorkAreaId, status, dateFrom, dateTo);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  // Sidang terdekat duluan, yang belum bertanggal (Draft) paling belakang
  query += ` ORDER BY (courts.date IS NULL), courts.date ASC, courts.time ASC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return attachOfficers(rows);
};

export const countAll = async (search, case_id, user_id, work_areas, filterWorkAreaId, status, dateFrom, dateTo) => {
  let query = `
    SELECT COUNT(*) as total
    FROM courts
    JOIN cases ON cases.id = courts.case_id
    JOIN cities ON cities.id = cases.city_id
  `;

  const { conditions, params } = buildFilters(search, case_id, user_id, work_areas, filterWorkAreaId, status, dateFrom, dateTo);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  const [[row]] = await db.query(query, params);
  return row.total;
};

export const getById = async (id) => {
  const [[rows]] = await db.query(`
    SELECT courts.*, cases.case_number AS case_number, cases.reporter_name as reporter_name, cities.name as city_name, cities.work_area_id, work_areas.name AS work_area_name, work_areas.address AS work_area_address, cases.submitted_at AS case_submitted_at, cases.verified_at AS case_verified_at,
      (SELECT c2.settlement_method FROM courts c2 WHERE c2.case_id = courts.case_id AND c2.id <> courts.id AND c2.settlement_method IS NOT NULL AND c2.settlement_method <> '' ORDER BY c2.session_number LIMIT 1) AS case_settlement_method
    FROM courts
    JOIN cases ON cases.id = courts.case_id
    JOIN cities ON cities.id = cases.city_id
    LEFT JOIN work_areas ON work_areas.id = cities.work_area_id
    WHERE courts.id = ?
    `, [id]);
  return rows ? attachOfficers(rows) : rows;
};

export const create = async (id, case_id, status, { date = null, time = null, panel, clerk } = {}) => {
  // Nomor urut sidang pada perkara ini; petugas diwarisi dari sidang sebelumnya bila tidak ditentukan.
  const [[{ last_number }]] = await db.query(
    "SELECT COALESCE(MAX(session_number), 0) AS last_number FROM courts WHERE case_id = ?",
    [case_id]
  );
  const session_number = last_number + 1;
  await db.query(
    "INSERT INTO courts (id, case_id, session_number, date, time, status) VALUES (?, ?, ?, ?, ?, ?)",
    [id, case_id, session_number, date, time, status]
  );
  const hasPanel = Array.isArray(panel) && panel.length > 0;
  await replaceOfficers(id, { panel: hasPanel ? panel : undefined, clerk: clerk || undefined });
  await copyOfficersFromPrevious(id, case_id, { copyPanel: !hasPanel, copyClerk: !clerk });
  return { id, case_id, session_number, date, time, status };
};

export const update = async (id, status, date, time, settlement_method, court_result, reason, panel, clerk, reporter_present, reported_present) => {
  await db.query(
    "UPDATE courts SET status = ?, date = ?, time = ?, settlement_method = ?, court_result = ?, reason = ?, reporter_present = ?, reported_present = ? WHERE id = ?",
    [status, date, time, settlement_method, court_result, reason, reporter_present, reported_present, id]
  );
  await replaceOfficers(id, { panel, clerk });
  return { id, status, date, time, settlement_method, court_result, reason, reporter_present, reported_present };
};

export const schedule = async (id, status, date, time, panel, clerk) => {
  await db.query("UPDATE courts SET status = ?, date = ?, time = ? WHERE id = ?", [status, date, time, id]);
  await replaceOfficers(id, { panel, clerk });
  return { id, status, date, time };
};

export const result = async (id, status, settlement_method, court_result, reason, reporter_present, reported_present) => {
  await db.query(
    "UPDATE courts SET status = ?, settlement_method = ?, court_result = ?, reason = ?, reporter_present = ?, reported_present = ? WHERE id = ?",
    [status, settlement_method, court_result, reason, reporter_present, reported_present, id]
  );
  return { id, status, settlement_method, court_result, reason, reporter_present, reported_present };
};

// Buat email penyelesaian kasus: hasil sidang Completed terakhir
export const setMinutesFile = async (id, minutes_file) => {
  await db.query("UPDATE courts SET minutes_file = ? WHERE id = ?", [minutes_file, id]);
};

export const getLatestCompletedByCaseId = async (case_id) => {
  const [[row]] = await db.query(
    `SELECT settlement_method, court_result
     FROM courts
     WHERE case_id = ? AND status = 'Completed'
     ORDER BY updated_at DESC
     LIMIT 1`,
    [case_id]
  );
  return row || null;
};

// Sidang terakhir (nomor urut tertinggi) pada sebuah perkara, dipakai untuk memeriksa batas sidang ke-II.
export const getLatestByCaseId = async (case_id, excludeId = null) => {
  const [[row]] = await db.query(
    `SELECT id, session_number, status, date
     FROM courts
     WHERE case_id = ? AND (? IS NULL OR id <> ?)
     ORDER BY session_number DESC
     LIMIT 1`,
    [case_id, excludeId, excludeId]
  );
  return row || null;
};

// Metode penyelesaian yang sudah tercatat pada sidang lain di perkara ini (selain sidang `excludeId`), atau null.
export const getSettlementMethodByCaseId = async (case_id, excludeId = null) => {
  const [[row]] = await db.query(
    `SELECT settlement_method FROM courts
     WHERE case_id = ? AND settlement_method IS NOT NULL AND settlement_method <> '' AND (? IS NULL OR id <> ?)
     ORDER BY session_number LIMIT 1`,
    [case_id, excludeId, excludeId]
  );
  return row ? row.settlement_method : null;
};

// Status sidang dengan nomor urut tertentu pada sebuah perkara (null bila tidak ada).
export const getSessionStatus = async (case_id, session_number) => {
  const [[row]] = await db.query("SELECT status FROM courts WHERE case_id = ? AND session_number = ?", [case_id, session_number]);
  return row ? row.status : null;
};

// Jumlah sidang berstatus Absent pada perkara ini (selain sidang `excludeId`).
export const countAbsentByCaseId = async (case_id, excludeId = null) => {
  const [[{ total }]] = await db.query(
    "SELECT COUNT(*) AS total FROM courts WHERE case_id = ? AND status = 'Absent' AND (? IS NULL OR id <> ?)",
    [case_id, excludeId, excludeId]
  );
  return Number(total);
};

export const remove = async (id) => {
  await db.query("DELETE FROM courts WHERE id = ?", [id]);
};

// Draft agenda sidang yang `days` hari nggak disentuh dihapus; updated_at otomatis ter-bump (ON UPDATE)
export const deleteStaleDrafts = async (days) => {
  const [result] = await db.query(
    `DELETE FROM courts WHERE status = 'Draft' AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)`,
    [days]
  );
  return result.affectedRows;
};
