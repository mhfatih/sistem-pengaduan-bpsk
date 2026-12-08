import { db } from "../../../config/database.js";

// Satu baris per tanggal, biar bisa nampilin pengunjung hari ini
export const increment = async () => {
  await db.query(
    `INSERT INTO site_visits (visit_date, total_visits) VALUES (CURDATE(), 1)
     ON DUPLICATE KEY UPDATE total_visits = total_visits + 1`
  );
};

export const getTodayCount = async () => {
  const [[row]] = await db.query(
    `SELECT total_visits FROM site_visits WHERE visit_date = CURDATE()`
  );
  return row ? Number(row.total_visits) : 0;
};
