import { db } from "../../../config/database.js";

const buildFilters = (search) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push(`(modules.name LIKE ?)`);
    params.push(`%${search}%`);
  }

  return { conditions, params };
};

export const getAll = async (limit, offset, search) => {
  let query = `
    SELECT 
      menus.*,
      modules.name AS module_name,
      modules.label AS module_label,
      modules.code AS module_code,
      modules.url AS module_url,
      modules.icon AS module_icon,
      parent.module_id AS parent_module_id,
      parent_module.name AS parent_name
    FROM menus
    JOIN modules ON modules.id = menus.module_id
    LEFT JOIN menus parent ON parent.id = menus.parent_id
    LEFT JOIN modules parent_module ON parent_module.id = parent.module_id
  `;

  const { conditions, params } = buildFilters(search);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  query += ` ORDER BY menus.sort_order LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

export const countAll = async (search) => {
  let query = `SELECT COUNT(*) as total FROM menus`;

  const { conditions, params } = buildFilters(search);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  const [[row]] = await db.query(query, params);
  return row.total;
};

export const getById = async (id) => {
  const [rows] = await db.query(`
    SELECT 
      menus.*,
      modules.name AS module_name,
      modules.label AS module_label,
      modules.code AS module_code,
      modules.url AS module_url,
      modules.icon AS module_icon,
      parent.module_id AS parent_module_id,
      parent_module.name AS parent_name
    FROM menus
    JOIN modules ON modules.id = menus.module_id
    LEFT JOIN menus parent ON parent.id = menus.parent_id
    LEFT JOIN modules parent_module ON parent_module.id = parent.module_id
    WHERE menus.id = ?`, [id]);
  return rows[0];
};

export const create = async (id, module_id, parent_id, sort_order) => {
  await db.query(
    "INSERT INTO menus (id, module_id, parent_id, sort_order) VALUES (?, ?, ?, ?)",
    [id, module_id, parent_id, sort_order]
  );
  return { id, module_id, parent_id, sort_order };
};

export const update = async (id, parent_id, sort_order) => {
  await db.query(
    "UPDATE menus SET parent_id = ?, sort_order = ? WHERE id = ?",
    [parent_id, sort_order, id]
  );
  return { id, parent_id, sort_order };
};

export const remove = async (id) => {
  await db.query("DELETE FROM menus WHERE id = ?", [id]);
};

export const getByModuleId = async (module_id) => {
  const [rows] = await db.query("SELECT * FROM menus WHERE module_id = ?", [module_id]);
  return rows[0];
};

export const countChildren = async (id) => {
  const [[row]] = await db.query(
    `SELECT COUNT(*) as total FROM menus WHERE parent_id = ?`,
    [id]
  );
  return row.total;
};
