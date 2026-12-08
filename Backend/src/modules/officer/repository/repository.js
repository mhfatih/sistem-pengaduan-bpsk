import { db } from "../../../config/database.js";

const buildFilters = (search, work_areas, workAreaId, role) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push("officers.name LIKE ?");
    params.push(`%${search}%`);
  }
  // Petugas wilayah tertentu (mis. Admin) hanya melihat petugas di wilayah kerjanya.
  if (work_areas && work_areas.length > 0) {
    conditions.push(`officers.work_area_id IN (${work_areas.map(() => "?").join(",")})`);
    params.push(...work_areas);
  }
  if (workAreaId) {
    conditions.push("officers.work_area_id = ?");
    params.push(workAreaId);
  }
  if (role) {
    conditions.push("officers.role = ?");
    params.push(role);
  }
  return { conditions, params };
};

export const getAll = async (limit, offset, search, work_areas, workAreaId, role) => {
  let query = `
    SELECT officers.*, work_areas.name AS work_area_name
    FROM officers
    LEFT JOIN work_areas ON work_areas.id = officers.work_area_id
  `;
  const { conditions, params } = buildFilters(search, work_areas, workAreaId, role);
  if (conditions.length > 0) query += " WHERE " + conditions.join(" AND ");
  query += " ORDER BY work_areas.name ASC, FIELD(officers.role, 'Government', 'Consumer', 'Business', 'Clerk'), officers.name ASC LIMIT ? OFFSET ?";
  params.push(limit, offset);
  const [rows] = await db.query(query, params);
  return rows;
};

export const countAll = async (search, work_areas, workAreaId, role) => {
  let query = "SELECT COUNT(*) AS total FROM officers";
  const { conditions, params } = buildFilters(search, work_areas, workAreaId, role);
  if (conditions.length > 0) query += " WHERE " + conditions.join(" AND ");
  const [[row]] = await db.query(query, params);
  return row.total;
};

// Pilihan untuk dropdown pada form sidang: hanya petugas aktif di wilayah kasus terkait.
export const getOptions = async (workAreaId) => {
  const [rows] = await db.query(
    "SELECT id, name, role FROM officers WHERE work_area_id = ? AND is_active = 1 ORDER BY name ASC",
    [workAreaId]
  );
  return rows;
};

export const getById = async (id) => {
  const [[row]] = await db.query(
    `SELECT officers.*, work_areas.name AS work_area_name
     FROM officers
     LEFT JOIN work_areas ON work_areas.id = officers.work_area_id
     WHERE officers.id = ?`,
    [id]
  );
  return row;
};

export const getDuplicate = async (workAreaId, role, name, excludeId = null) => {
  const [[row]] = await db.query(
    "SELECT id FROM officers WHERE work_area_id = ? AND role = ? AND name = ? AND id <> ? LIMIT 1",
    [workAreaId, role, name, excludeId || ""]
  );
  return row;
};

export const create = async (id, workAreaId, name, role, isActive, email, phone) => {
  await db.query(
    "INSERT INTO officers (id, work_area_id, name, role, is_active, email, phone) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [id, workAreaId, name, role, isActive, email, phone]
  );
  return { id, work_area_id: workAreaId, name, role, is_active: isActive, email, phone };
};

export const update = async (id, workAreaId, name, role, isActive, email, phone) => {
  await db.query(
    "UPDATE officers SET work_area_id = ?, name = ?, role = ?, is_active = ?, email = ?, phone = ? WHERE id = ?",
    [workAreaId, name, role, isActive, email, phone, id]
  );
};

export const remove = async (id) => {
  await db.query("DELETE FROM officers WHERE id = ?", [id]);
};

// Petugas menurut daftar id -- untuk memeriksa dan mengirim pemberitahuan penugasan sidang.
export const getByIds = async (ids) => {
  if (!ids || ids.length === 0) return [];
  const [rows] = await db.query("SELECT id, work_area_id, name, role, email, is_active FROM officers WHERE id IN (?)", [ids]);
  return rows;
};

// Jumlah penugasan sidang yang memakai petugas ini (tabel court_officers).
export const countCourtUsage = async (id) => {
  const [[row]] = await db.query("SELECT COUNT(*) AS total FROM court_officers WHERE officer_id = ?", [id]);
  return row.total;
};
