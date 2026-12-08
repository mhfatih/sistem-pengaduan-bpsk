import { db } from "../../../config/database.js";

const buildFilters = (search, case_id, user_id, work_areas) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push(`(case_reporteds.company LIKE ?)`);
    params.push(`%${search}%`);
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

  return { conditions, params };
};

export const getAll = async (limit, offset, search, case_id, user_id, work_areas) => {
  let query = `
    SELECT case_reporteds.*, cases.case_number AS case_number, cases.reporter_name AS reporter_name, cities.name AS city_name
    FROM case_reporteds
    JOIN cases ON cases.id = case_reporteds.case_id
    JOIN cities ON cities.id = case_reporteds.city_id
  `;

  const { conditions, params } = buildFilters(search, case_id, user_id, work_areas);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  query += ` ORDER BY case_reporteds.sort_order ASC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

export const countAll = async (search, case_id, user_id, work_areas) => {
  let query = `
    SELECT COUNT(*) as total
    FROM case_reporteds
    JOIN cases ON cases.id = case_reporteds.case_id
    JOIN cities ON cities.id = cases.city_id
  `;

  const { conditions, params } = buildFilters(search, case_id, user_id, work_areas);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  const [[row]] = await db.query(query, params);
  return row.total;
};

// Pemakaian internal, akses kasus sudah dicek di pemanggil
export const getAllByCaseId = async (case_id) => {
  const [rows] = await db.query(
    `SELECT case_reporteds.*, cities.name as city_name
     FROM case_reporteds
     LEFT JOIN cities ON cities.id = case_reporteds.city_id
     WHERE case_id = ? ORDER BY sort_order ASC`,
    [case_id]
  );
  return rows;
};

export const getById = async (id) => {
  const [[rows]] = await db.query(`
    SELECT case_reporteds.*, cases.status, cases.reporter_name as case_name, cities.name as city_name, cities.work_area_id
    FROM case_reporteds 
    JOIN cases ON cases.id = case_reporteds.case_id
    JOIN cities ON cities.id = cases.city_id
    WHERE case_reporteds.id = ?
    `, [id]);
  return rows;
};

export const create = async (id, case_id, city_id, company, owner, address, postal_code, phone, email) => {
  await db.query(
    "INSERT INTO case_reporteds (id, case_id, city_id, company, owner, address, postal_code, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [id, case_id, city_id, company, owner, address, postal_code, phone, email]
  );
  return { id, case_id, city_id, company, owner, address, postal_code, phone, email };
};

export const update = async (id, city_id, company, owner, address, postal_code, phone, email) => {
  await db.query(
    "UPDATE case_reporteds SET city_id = ?, company = ?, owner = ?, address = ?, postal_code = ?, phone = ?, email = ? WHERE id = ?",
    [city_id, company, owner, address, postal_code, phone, email, id]
  );
  return { id, city_id, company, owner, address, postal_code, phone, email };
};

export const remove = async (id) => {
  await db.query("DELETE FROM case_reporteds WHERE id = ?", [id]);
};

export const insertMany = async (rows, conn = db) => {
  if (rows.length === 0) return;
  await conn.query(
    `
    INSERT INTO case_reporteds (id, case_id, sort_order, city_id, company, owner, address, postal_code, phone, email)
    VALUES ?
    ON DUPLICATE KEY UPDATE
      sort_order = VALUES(sort_order),
      city_id = VALUES(city_id),
      company = VALUES(company),
      owner = VALUES(owner),
      address = VALUES(address),
      postal_code = VALUES(postal_code),
      phone = VALUES(phone),
      email = VALUES(email)
    `,
    [rows]
  );
};

export const deleteMany = async (case_id, relations, conn = db) => {
  if (!relations || relations.length === 0) {
    await conn.query(
      `DELETE FROM case_reporteds WHERE case_id = ?`,
      [case_id]
    );
    return;
  }

  await conn.query(
    `
    DELETE FROM case_reporteds
    WHERE case_id = ? AND id NOT IN (?)
    `,
    [case_id, relations]
  );
};