import { db } from "../../../config/database.js";

export const getById = async (id) => {
  const [[rows]] = await db.query(`
    SELECT users.id, users.name, users.email, users.nik, users.age, users.gender, users.phone,
      users.address, users.postal_code, users.city_id,
      cities.name AS city_name, cities.work_area_id, work_areas.name AS work_area_name
    FROM users
    LEFT JOIN cities ON cities.id = users.city_id
    LEFT JOIN work_areas ON work_areas.id = cities.work_area_id
    WHERE users.id = ?
    `, [id]);
  return rows;
};

export const update = async (id, name, nik, age, gender, phone, address, postal_code, city_id) => {
  await db.query(
    "UPDATE users SET name = ?, nik = ?, age = ?, gender = ?, phone = ?, address = ?, postal_code = ?, city_id = ? WHERE id = ?",
    [name, nik, age, gender, phone, address, postal_code, city_id, id]
  );
  return { id, name, nik, age, gender, phone, address, postal_code, city_id };
};

export const getPicture = async (id) => {
  const [[row]] = await db.query("SELECT profile_picture FROM users WHERE id = ?", [id]);
  return row?.profile_picture || null;
};

export const setPicture = async (id, ref) => {
  await db.query("UPDATE users SET profile_picture = ? WHERE id = ?", [ref, id]);
};
