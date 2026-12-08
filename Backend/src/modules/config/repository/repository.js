import { db } from "../../../config/database.js";

export const get = async () => {
  const [rows] = await db.query("SELECT * FROM config LIMIT 1");
  return rows[0];
};

export const getPublic = async () => {
  const [rows] = await db.query(
    "SELECT name, description, contact_phone, contact_email, contact_hours, show_stats, auth_picture_file, logo_file FROM config LIMIT 1"
  );
  return rows[0];
};

export const update = async (name, description, contact_phone, contact_email, contact_hours, show_stats, auth_picture_file, logo_file) => {
  await db.query(
    "UPDATE config SET name = ?, description = ?, contact_phone = ?, contact_email = ?, contact_hours = ?, show_stats = ?, auth_picture_file = ?, logo_file = ? LIMIT 1",
    [name, description, contact_phone, contact_email, contact_hours, show_stats, auth_picture_file, logo_file]
  );
};
