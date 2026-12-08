import { db } from "../../../config/database.js";

const buildFilters = (search) => {
  const conditions = [];
  const params = [];

  if (search) {
    conditions.push(`(work_areas.name LIKE ?)`);
    params.push(`%${search}%`);
  }

  return { conditions, params };
};

export const getAll = async (limit, offset, search) => {
  let query = `
    SELECT work_areas.*, cities.name as city_name
    FROM work_areas
    LEFT JOIN cities ON cities.id = work_areas.city_id
  `;

  const { conditions, params } = buildFilters(search);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  query += ` ORDER BY work_areas.name ASC LIMIT ? OFFSET ?`;
  params.push(limit, offset);

  const [rows] = await db.query(query, params);
  return rows;
};

export const countAll = async (search) => {
  let query = `SELECT COUNT(*) as total FROM work_areas`;

  const { conditions, params } = buildFilters(search);

  if (conditions.length > 0) {
    query += ` WHERE ` + conditions.join(" AND ");
  }

  const [[row]] = await db.query(query, params);
  return row.total;
};

// Landing page publik: cuma field yang aman ditampilkan ke tamu
export const getAllPublic = async () => {
  const [rows] = await db.query(
    "SELECT id, name, description, location, address, phone, email, postal_code FROM work_areas ORDER BY name ASC"
  );
  return rows;
};

// Dropdown wilayah di form Case: cuma id dan name, bukan SELECT * seperti endpoint admin
export const getOptions = async () => {
  const [rows] = await db.query("SELECT id, name FROM work_areas ORDER BY name ASC");
  return rows;
};

export const getById = async (id) => {
  const [rows] = await db.query(
    `SELECT work_areas.*, cities.name as city_name
     FROM work_areas
     LEFT JOIN cities ON cities.id = work_areas.city_id
     WHERE work_areas.id = ?`,
    [id]
  );
  return rows[0];
};

export const getByName = async (name) => {
  const [rows] = await db.query("SELECT * FROM work_areas WHERE name = ?", [name]);
  return rows[0];
};

export const create = async (id, name, description, location, address, phone, email, postal_code, city_id) => {
  await db.query(
    `INSERT INTO work_areas (id, name, description, location, address, phone, email, postal_code, city_id)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, name, description, location, address, phone, email, postal_code, city_id]
  );
  return { id, name, description, location, address, phone, email, postal_code, city_id };
};

export const update = async (id, name, description, location, address, phone, email, postal_code, city_id) => {
  await db.query(
    `UPDATE work_areas SET name = ?, description = ?, location = ?, address = ?, phone = ?, email = ?, postal_code = ?, city_id = ?
     WHERE id = ?`,
    [name, description, location, address, phone, email, postal_code, city_id, id]
  );
  return { id, name, description, location, address, phone, email, postal_code, city_id };
};

export const remove = async (id) => {
  await db.query("DELETE FROM work_areas WHERE id = ?", [id]);
};

// Buat chatbot (endpoint internal): data publik wilayah kerja dan kabupaten/kota yang dicakup
export const getPublicWithCities = async () => {
  const [areas] = await db.query(
    "SELECT id, name, description, address, phone, email, postal_code FROM work_areas ORDER BY name ASC"
  );
  const [cities] = await db.query("SELECT work_area_id, name FROM cities ORDER BY name ASC");
  // Nama field sengaja panjang dan eksplisit (telepon_wkp, bukan phone) supaya chatbot tidak tertukar dengan kontak umum BPSK Provinsi.
  return areas.map((a) => ({
    nama_wkp: a.name,
    deskripsi: a.description,
    cakupan_kabupaten_kota: cities.filter((c) => c.work_area_id === a.id).map((c) => c.name),
    alamat_kantor_wkp: a.address,
    kode_pos: a.postal_code,
    telepon_wkp: a.phone,
    email_wkp: a.email,
  }));
};
