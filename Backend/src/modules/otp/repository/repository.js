import { db } from "../../../config/database.js";

// OTP di verification_codes, kunci (user_id, purpose): "register" atau "email_change". Kode baru menimpa yang lama
export const PURPOSE_REGISTER = "register";
export const PURPOSE_EMAIL_CHANGE = "email_change";

export const get = async (user_id, purpose) => {
  const [rows] = await db.query("SELECT * FROM verification_codes WHERE user_id = ? AND purpose = ?", [user_id, purpose]);
  return rows[0] || null;
};

export const upsert = async (user_id, purpose, otpHash, expiresAt, newEmail = null) => {
  await db.query(
    `INSERT INTO verification_codes (user_id, purpose, new_email, otp_hash, expires_at, attempts)
     VALUES (?, ?, ?, ?, ?, 0)
     ON DUPLICATE KEY UPDATE
       new_email = VALUES(new_email),
       otp_hash = VALUES(otp_hash),
       expires_at = VALUES(expires_at),
       attempts = 0,
       updated_at = CURRENT_TIMESTAMP`,
    [user_id, purpose, newEmail, otpHash, expiresAt]
  );
};

export const remove = async (user_id, purpose) => {
  await db.query("DELETE FROM verification_codes WHERE user_id = ? AND purpose = ?", [user_id, purpose]);
};

// Dipanggil tiap OTP salah, buat blokir setelah terlalu banyak percobaan
export const incrementAttempts = async (user_id, purpose) => {
  await db.query("UPDATE verification_codes SET attempts = attempts + 1 WHERE user_id = ? AND purpose = ?", [user_id, purpose]);
};
