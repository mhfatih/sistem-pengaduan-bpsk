import mysql from "mysql2/promise";
import dotenv from "dotenv";

dotenv.config();

// Log sekali pas startup buat mastiin DB_SSL kebaca bener
console.log("DB_SSL env value:", JSON.stringify(process.env.DB_SSL));

export const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  dateStrings: true,
  charset: "utf8mb4",
  // TiDB Cloud wajib TLS, MySQL lokal nggak; aktif kalau DB_SSL=true
  ssl: (process.env.DB_SSL || "").trim() === "true" ? { minVersion: "TLSv1.2", rejectUnauthorized: true } : undefined,
});

// Server DB (TiDB Cloud / hosting) biasanya berzona waktu UTC, jadi created_at
// & updated_at (CURRENT_TIMESTAMP) tercatat 7 jam lebih lambat dari WIB.
// Set zona waktu sesi tiap koneksi baru ke WIB. Kolom TIMESTAMP disimpan sebagai
// UTC di dalam DB, jadi data lama otomatis ikut tampil dengan jam WIB.
db.pool.on("connection", (conn) => {
  conn.query("SET time_zone = '+07:00'");
});

export const checkDBConnection = async () => {
  try {
    const connection = await db.getConnection();
    await connection.ping();
    connection.release();
    console.log("📦 Database connected successfully!");
    return true;
  } catch (err) {
    console.error("❌ Database connection error");
    return false;
  }
};
