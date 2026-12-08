import { db } from "../../../config/database.js";
import { deleteFile } from "../../../utils/file.util.js";
import { LOSS_SELECT } from "../../../utils/loss.util.js";

const buildFilters = (search, status, user_id, work_areas, scope) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push(`(cases.reporter_name LIKE ? OR cities.name LIKE ? OR cases.case_number LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }

  if (status) {
    // Boleh lebih dari satu status, dipisah koma (misal "Approved,In Progress").
    const statuses = String(status).split(",").map((s) => s.trim()).filter(Boolean);
    conditions.push(`(cases.status IN (${statuses.map(() => "?").join(",")}))`);
    params.push(...statuses);
  }

  if (work_areas && work_areas.length > 0 && scope === "mine") {
    // Petugas yang hanya ingin melihat pengaduan yang dia buat sendiri.
    conditions.push(`cases.user_id = ?`);
    params.push(user_id);
  } else if (work_areas && work_areas.length > 0 && scope === "public") {
    // Pengaduan masyarakat di wilayah petugas (tanpa pengaduan buatan petugas itu sendiri).
    const placeholders = work_areas.map(() => "?").join(",");
    conditions.push(`(cases.user_id <> ? AND cities.work_area_id IN (${placeholders}) AND cases.status NOT IN ('Draft','Rejected'))`);
    params.push(user_id, ...work_areas);
  } else if (work_areas && work_areas.length > 0) {
    const placeholders = work_areas.map(() => "?").join(",");
    conditions.push(`(cases.user_id = ? OR (cities.work_area_id IN (${placeholders}) AND cases.status NOT IN ('Draft','Rejected')))`);
    params.push(user_id, ...work_areas);
  } else {
    conditions.push(`cases.user_id = ?`);
    params.push(user_id);
  }

  return { conditions, params };
};

export const getAll = async (limit, offset, search, status, user_id, work_areas, scope) => {

  let query = `
    SELECT cases.*, ${LOSS_SELECT}, users.name AS user_name, cities.name AS city_name, cities.work_area_id, work_areas.name AS work_area_name
    FROM cases
    JOIN users ON users.id = cases.user_id
    LEFT JOIN cities ON cities.id = cases.city_id
    LEFT JOIN work_areas ON cities.work_area_id = work_areas.id
  `;

  const { conditions, params } = buildFilters(search, status, user_id, work_areas, scope);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  query += ` ORDER BY cases.created_at DESC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

export const countAll = async (search, status, user_id, work_areas, scope) => {

  let query = `
    SELECT COUNT(*) as total
    FROM cases
    JOIN users ON users.id = cases.user_id
    LEFT JOIN cities ON cities.id = cases.city_id
  `;

  const { conditions, params } = buildFilters(search, status, user_id, work_areas, scope);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  const [[row]] = await db.query(query, params);
  return row.total;
};

export const getById = async (id) => {
  const [[rows]] = await db.query(`
    SELECT cases.*, ${LOSS_SELECT}, cities.name as city_name, cities.work_area_id, work_areas.name as work_area_name, work_areas.address AS work_area_address,
      creator.name AS created_by_name,
      submitter.name AS submitted_by_name,
      verifier.name AS verified_by_name,
      processor.name AS processed_by_name,
      completer.name AS completed_by_name
    FROM cases
    LEFT JOIN cities ON cities.id = cases.city_id
    LEFT JOIN work_areas on cities.work_area_id = work_areas.id
    LEFT JOIN users creator ON creator.id = cases.user_id
    LEFT JOIN users submitter ON submitter.id = cases.submitted_by
    LEFT JOIN users verifier ON verifier.id = cases.verified_by
    LEFT JOIN users processor ON processor.id = cases.processed_by
    LEFT JOIN users completer ON completer.id = cases.completed_by
    WHERE cases.id = ?
    `, [id]);
  return rows;
};

export const create = async (id, user_id, status) => {
  await db.query(
    "INSERT INTO cases (id, user_id, status) VALUES (?, ?, ?)",
    [id, user_id, status]
  );
  return { id, user_id, status };
};

export const send = async (id, status, submitted_at, submitted_by) => {
  await db.query(
    "UPDATE cases SET status = ?, submitted_at = ?, submitted_by = ? WHERE id = ?",
    [status, submitted_at, submitted_by, id]
  );
  return { id, status, submitted_at, submitted_by };
};

export const verify = async (id, status, case_number, rejected_reason, verified_at, verified_by) => {
  await db.query(
    "UPDATE cases SET status = ?, case_number = ?, rejected_reason = ?, verified_at = ?, verified_by = ? WHERE id = ?",
    [status, case_number, rejected_reason, verified_at, verified_by, id]
  );
  return { id, status, case_number, rejected_reason, verified_at, verified_by };
};

export const process = async (id, status, processed_at, processed_by) => {
  await db.query(
    "UPDATE cases SET status = ?, processed_at = ?, processed_by = ? WHERE id = ?",
    [status, processed_at, processed_by, id]
  );
  return { id, status, processed_at, processed_by };
};

export const complete = async (id, status, loss_amount, decision, court_file, completed_at, completed_by) => {
  await db.query(
    "UPDATE cases SET status = ?, loss_amount = ?, decision = ?, court_file = ?, completed_at = ?, completed_by = ? WHERE id = ?",
    [status, loss_amount, decision, court_file, completed_at, completed_by, id]
  );
  return { id, status, loss_amount, decision, court_file, completed_at, completed_by };
};

export const withdraw = async (id, status, cancelled_at) => {
  await db.query(
    "UPDATE cases SET status = ?, cancelled_at = ? WHERE id = ?",
    [status, cancelled_at, id]
  );
  return { id, status, cancelled_at };
};

export const remove = async (id) => {
  await db.query("DELETE FROM case_rejections WHERE case_id = ?", [id]);
  await db.query("DELETE FROM cases WHERE id = ?", [id]);
};

// updated_at di-bump manual karena update case_reporteds nggak menyentuh baris cases
export const touch = async (id, conn = db) => {
  await conn.query("UPDATE cases SET updated_at = NOW() WHERE id = ?", [id]);
};

// Dipakai job cleanupStaleDrafts; updated_at otomatis ter-bump tiap form step disimpan
export const deleteStaleDrafts = async (days) => {
  // Berkas yang sempat diunggah pada draft ikut dihapus dari penyimpanan.
  const [stale] = await db.query(
    `SELECT reporter_ktp_file, reporter_contextual_file, complaint_receipt_file, complaint_evidence_file, court_file FROM cases WHERE status = 'Draft' AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)`,
    [days]
  );
  const [result] = await db.query(
    `DELETE FROM cases WHERE status = 'Draft' AND updated_at < DATE_SUB(NOW(), INTERVAL ? DAY)`,
    [days]
  );
  stale.forEach((row) => Object.values(row).forEach(deleteFile));
  return result.affectedRows;
};

// Buat chatbot (status publik): sengaja cuma kolom status dan tanggal, bukan data lengkap
export const getStatusByCaseNumber = async (case_number) => {
  const [[row]] = await db.query(
    `SELECT case_number, status, rejected_reason, submitted_at, verified_at, processed_at, completed_at, cancelled_at
     FROM cases WHERE case_number = ?`,
    [case_number]
  );
  return row || null;
};

// Buat chatbot (kasus saya): user_id berasal dari sesi login, bukan input AI
export const getSummaryByUserId = async (user_id) => {
  const [rows] = await db.query(
    `SELECT id, case_number, status, submitted_at, verified_at, processed_at, completed_at, cancelled_at
     FROM cases WHERE user_id = ? ORDER BY created_at DESC LIMIT 20`,
    [user_id]
  );
  return rows;
};

// Statistik landing page: cuma agregat angka, Draft dikecualikan
export const getPublicStats = async () => {
  const [[row]] = await db.query(
    `SELECT
      COUNT(*) AS total_handled,
      SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS total_completed
     FROM cases
     WHERE status != 'Draft'`
  );
  return {
    total_handled: Number(row.total_handled) || 0,
    total_completed: Number(row.total_completed) || 0,
  };
};

export const getLastCaseNumber = async (year) => {
  const query = `
    SELECT case_number 
    FROM cases 
    WHERE case_number LIKE ? 
    ORDER BY CAST(SUBSTRING_INDEX(case_number, '/', 1) AS UNSIGNED) DESC
    LIMIT 1
  `;

  const [[row]] = await db.query(query, [`%/${year}`]);
  return row ? row.case_number : null;
};
// Data laporan admin: pengaduan non-Draf di wilayah yang boleh diakses; filter status, tanggal, wilayah
export const getReportRows = async ({ work_areas, status, dateFrom, dateTo, workAreaId }) => {
  if (!work_areas || work_areas.length === 0) return [];
  const conditions = ["cases.status <> 'Draft'"];
  const params = [];

  const allowed = workAreaId && work_areas.includes(workAreaId) ? [workAreaId] : work_areas;
  conditions.push(`cities.work_area_id IN (${allowed.map(() => "?").join(",")})`);
  params.push(...allowed);

  if (status) {
    const statuses = String(status).split(",").map((v) => v.trim()).filter(Boolean);
    if (statuses.length > 0) {
      conditions.push(`cases.status IN (${statuses.map(() => "?").join(",")})`);
      params.push(...statuses);
    }
  }
  if (dateFrom) {
    conditions.push("DATE(COALESCE(cases.submitted_at, cases.created_at)) >= ?");
    params.push(dateFrom);
  }
  if (dateTo) {
    conditions.push("DATE(COALESCE(cases.submitted_at, cases.created_at)) <= ?");
    params.push(dateTo);
  }

  const [rows] = await db.query(
    `SELECT cases.id, cases.case_number, cases.status, cases.complaint_type, cases.reporter_name, cases.decision, cases.loss_amount,
            COALESCE(cases.submitted_at, cases.created_at) AS entered_at, cases.completed_at,
            cities.name AS city_name, work_areas.name AS work_area_name,
            (SELECT GROUP_CONCAT(cr.company ORDER BY cr.sort_order SEPARATOR ', ') FROM case_reporteds cr WHERE cr.case_id = cases.id) AS reported_names,
            (SELECT COUNT(*) FROM courts c WHERE c.case_id = cases.id) AS hearing_count
     FROM cases
     LEFT JOIN cities ON cities.id = cases.city_id
     LEFT JOIN work_areas ON work_areas.id = cities.work_area_id
     WHERE ${conditions.join(" AND ")}
     ORDER BY COALESCE(cases.submitted_at, cases.created_at) DESC
     LIMIT 5000`,
    params
  );
  return rows;
};
