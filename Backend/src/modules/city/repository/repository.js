import { db } from "../../../config/database.js";

const buildFilters = (search, work_area_id) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push(`(cities.name LIKE ? OR work_areas.name LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`);
  }

  if (work_area_id) {
    conditions.push(`cities.work_area_id = ?`);
    params.push(work_area_id);
  }

  return { conditions, params };
};

export const getAll = async (limit, offset, search, work_area_id) => {
  let query = `
    SELECT cities.*, work_areas.name AS work_area_name
    FROM cities
    JOIN work_areas ON work_areas.id = cities.work_area_id
  `;
  
  const { conditions, params } = buildFilters(search, work_area_id);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  query += ` ORDER BY cities.name ASC, work_areas.name ASC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

export const countAll = async (search, work_area_id) => {
  let query = `
    SELECT COUNT(*) as total
    FROM cities
    JOIN work_areas ON work_areas.id = cities.work_area_id
  `;

  const { conditions, params } = buildFilters(search, work_area_id);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  const [[row]] = await db.query(query, params);
  return row.total;
};

export const getById = async (id) => {
  const [rows] = await db.query(`
    SELECT cities.*, work_areas.name AS work_area_name
    FROM cities
    JOIN work_areas ON work_areas.id = cities.work_area_id
    WHERE cities.id = ?`, [id]);
  return rows[0];
};

// Dropdown wilayah di form Case: cuma id dan name, bukan SELECT * seperti endpoint admin
export const getOptions = async () => {
  const [rows] = await db.query("SELECT id, name FROM cities ORDER BY name ASC");
  return rows;
};

export const create = async (id, work_area_id, name, description) => {
  await db.query(
    "INSERT INTO cities (id, work_area_id, name, description) VALUES (?, ?, ?, ?)",
    [id, work_area_id, name, description]
  );
  return { id, work_area_id, name, description };
};

export const update = async (id, work_area_id, name, description) => {
  await db.query(
    "UPDATE cities SET work_area_id = ?, name = ?, description = ? WHERE id = ?",
    [work_area_id, name, description, id]
  );
  return { id, work_area_id, name, description };
};

export const remove = async (id) => {
  await db.query("DELETE FROM cities WHERE id = ?", [id]);
};

export const getByNameInWorkArea = async (work_area_id, name) => {
  const [rows] = await db.query(
    "SELECT * FROM cities WHERE work_area_id = ? AND name = ?",
    [work_area_id, name]
  );
  return rows[0];
};

// work_areas -> cities ON DELETE CASCADE, jadi hapus wilayah harus dicek dulu
export const countByWorkArea = async (work_area_id) => {
  const [[row]] = await db.query(
    "SELECT COUNT(*) as total FROM cities WHERE work_area_id = ?",
    [work_area_id]
  );
  return row.total;
};

// cases.city_id dan case_reporteds.city_id ON DELETE CASCADE: hapus city tanpa cek bakal ngehapus kasusnya
export const countCases = async (id) => {
  const [[row]] = await db.query(
    "SELECT COUNT(*) as total FROM cases WHERE city_id = ?",
    [id]
  );
  return row.total;
};

// Terlapor punya city_id sendiri, terpisah dari cases.city_id, jadi dicek terpisah
export const countCaseReporteds = async (id) => {
  const [[row]] = await db.query(
    "SELECT COUNT(*) as total FROM case_reporteds WHERE city_id = ?",
    [id]
  );
  return row.total;
};
