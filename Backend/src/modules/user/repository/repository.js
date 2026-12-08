import { db } from "../../../config/database.js";

const buildFilters = (search, role_id, work_area_id) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push(`(users.name LIKE ? OR users.email LIKE ?)`);
    params.push(`%${search}%`, `%${search}%`);
  }

  if (role_id) {
    conditions.push(`(users.id IN (SELECT user_id FROM user_roles WHERE role_id = ?))`);
    params.push(role_id);
  }

  if (work_area_id) {
    conditions.push(`(users.id IN (SELECT user_id FROM user_work_areas WHERE work_area_id = ?))`);
    params.push(work_area_id);
  }

  return { conditions, params };
};

// Pilihan urutan daftar pengguna, nilai lain jatuh ke nama A-Z.
// Waktu aktif = saat email diverifikasi, kalau belum ada pakai waktu daftar
const SORT_ORDERS = {
  name_asc: "users.name ASC, users.id",
  name_desc: "users.name DESC, users.id",
  newest: "COALESCE(users.verified_at, users.created_at) DESC, users.id",
  oldest: "COALESCE(users.verified_at, users.created_at) ASC, users.id",
};

export const getAll = async (limit, offset, search, role_id, work_area_id, sort) => {
  // Roles dan work_areas lewat correlated subquery, bukan JOIN + GROUP BY, biar nggak cartesian product. User tanpa role hasilnya [], bukan [null]
  let query = `
    SELECT users.id, users.name, users.email, users.is_verified, users.verified_at,
      users.created_at, users.updated_at,
      COALESCE((
        SELECT JSON_ARRAYAGG(JSON_OBJECT('id', roles.id, 'name', roles.name))
        FROM user_roles
        JOIN roles ON roles.id = user_roles.role_id
        WHERE user_roles.user_id = users.id
      ), JSON_ARRAY()) AS roles,
      COALESCE((
        SELECT JSON_ARRAYAGG(JSON_OBJECT('id', work_areas.id, 'name', work_areas.name))
        FROM user_work_areas
        JOIN work_areas ON work_areas.id = user_work_areas.work_area_id
        WHERE user_work_areas.user_id = users.id
      ), JSON_ARRAY()) AS work_areas
    FROM users
  `;

  const { conditions, params } = buildFilters(search, role_id, work_area_id);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  query += ` ORDER BY ${Object.hasOwn(SORT_ORDERS, sort) ? SORT_ORDERS[sort] : SORT_ORDERS.name_asc} LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

// Query ringan buat broadcast email admin, nggak lewat getAll
export const getVerifiedEmailsByWorkArea = async (work_area_id) => {
  const [rows] = await db.query(
    `SELECT email FROM users
     WHERE is_verified = 1 AND email IS NOT NULL AND email != ''
       AND id IN (SELECT user_id FROM user_work_areas WHERE work_area_id = ?)`,
    [work_area_id]
  );
  return rows.map((r) => r.email);
};

export const countAll = async (search, role_id, work_area_id) => {
  let query = `SELECT COUNT(*) as total FROM users`;

  const { conditions, params } = buildFilters(search, role_id, work_area_id);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  const [[row]] = await db.query(query, params);
  return row.total;
};

export const getById = async (id) => {
  const [rows] = await db.query("SELECT * FROM users WHERE id = ?", [id]);
  return rows[0] || null;
};

export const getByEmail = async (email) => {
  const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [email]);
  return rows[0];
};

export const create = async (id, name, email, hashedPassword, verify) => {
  await db.query(
    "INSERT INTO users (id, name, email, password, is_verified, verified_at) VALUES (?, ?, ?, ?, ?, IF(? = 1, NOW(), NULL))",
    [id, name, email, hashedPassword, verify, verify]
  );
  return { id, name, email };
};

export const update = async (id, name, email, hashedPassword) => {
  await db.query(
    "UPDATE users SET name = ?, email = ?, password = ? WHERE id = ?",
    [name, email, hashedPassword, id]
  );
  return { id, name, email, hashedPassword };
};

export const updateEmail = async (id, email) => {
  await db.query("UPDATE users SET email = ? WHERE id = ?", [email, id]);
  return { id, email };
};

export const verify = async (id, verify) => {
  await db.query(
    "UPDATE users SET is_verified = ?, verified_at = IF(? = 1, NOW(), NULL) WHERE id = ?",
    [verify, verify, id]
  );
  return { id, verify };
};

export const changePassword = async (id, hashedPassword) => {
  await db.query(
    "UPDATE users SET password = ? WHERE id = ?",
    [hashedPassword, id]
  );
  return { id, hashedPassword };
};

export const remove = async (id) => {
  await db.query("DELETE FROM users WHERE id = ?", [id]);
  return true;
};

// cases punya FK ke users ON DELETE CASCADE, jadi delete user diblokir di service kalau masih ada kasus terkait
export const countRelatedCases = async (id) => {
  const [[row]] = await db.query(
    `SELECT COUNT(*) as total FROM cases
     WHERE user_id = ? OR submitted_by = ? OR verified_by = ? OR processed_by = ? OR completed_by = ?`,
    [id, id, id, id, id]
  );
  return row.total;
};


