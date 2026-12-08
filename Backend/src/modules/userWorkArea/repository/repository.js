import { db } from "../../../config/database.js";

const buildFilters = (search, user_id, work_area_id) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push(`(users.name LIKE ? OR work_areas.name LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`);
  }

  if (user_id) {
    conditions.push(`users.id = ?`);
    params.push(user_id);
  }

  if (work_area_id) {
    conditions.push(`work_areas.id = ?`);
    params.push(work_area_id);
  }

  return { conditions, params };
};

export const getAll = async (limit, offset, search, user_id, work_area_id) => {
  let query = `
    SELECT user_work_areas.*, users.name AS user_name, work_areas.name AS work_area_name
    FROM user_work_areas
    JOIN users ON users.id = user_work_areas.user_id
    JOIN work_areas ON work_areas.id = user_work_areas.work_area_id
  `;

  const { conditions, params } = buildFilters(search, user_id, work_area_id);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  query += `ORDER BY users.name ASC, work_areas.name ASC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

export const countAll = async (search, user_id, work_area_id) => {
  let query = `
    SELECT COUNT(*) as total
    FROM user_work_areas
    JOIN users ON users.id = user_work_areas.user_id
    JOIN work_areas ON work_areas.id = user_work_areas.work_area_id
  `;

  const { conditions, params } = buildFilters(search, user_id, work_area_id);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  const [[row]] = await db.query(query, params);
  return row.total;
};

export const create = async (user_id, work_area_id) => {
  await db.query(
    "INSERT INTO user_work_areas (user_id, work_area_id) VALUES (?, ?)",
    [user_id, work_area_id]
  );
  return { user_id, work_area_id };
};

export const remove = async (user_id, work_area_id) => {
  await db.query("DELETE FROM user_work_areas WHERE user_id = ? AND work_area_id = ?", [user_id, work_area_id]);
};

export const countByWorkAreaId = async (work_area_id) => {
  const [[row]] = await db.query(
    `SELECT COUNT(*) as total FROM user_work_areas WHERE work_area_id = ?`,
    [work_area_id]
  );
  return row.total;
};

export const checkRelations = async (user_id, work_area_id) => {
  const [rows] = await db.query(
    `SELECT * FROM user_work_areas WHERE user_id = ? AND work_area_id = ? LIMIT 1`,
    [user_id, work_area_id]
  );
  return rows[0];
};

export const getRelations = async (user_id) => {
  const [rows] = await db.query(`
    SELECT user_work_areas.*, work_areas.name AS work_area_name
    FROM user_work_areas
    JOIN work_areas ON work_areas.id = user_work_areas.work_area_id
    WHERE user_work_areas.user_id = ?
    ORDER BY work_areas.name ASC
    `, [user_id]
  );
  return rows;
};

export const insertMany = async (rows, conn = db) => {
  if (rows.length === 0) return;
  await conn.query(
    `
    INSERT INTO user_work_areas (user_id, work_area_id)
    VALUES ?
    ON DUPLICATE KEY UPDATE user_id = user_id
    `,
    [rows]
  );
};

export const deleteMany = async (user_id, relations, conn = db) => {
  if (!relations || relations.length === 0) {
    await conn.query(
      `DELETE FROM user_work_areas WHERE user_id = ?`,
      [user_id]
    );
    return;
  }

  await conn.query(
    `
    DELETE FROM user_work_areas
    WHERE user_id = ? AND work_area_id NOT IN (?)
    `,
    [user_id, relations]
  );
};