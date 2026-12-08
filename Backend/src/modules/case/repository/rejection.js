import { v4 as uuidv4 } from "uuid";
import { db } from "../../../config/database.js";

// Riwayat penolakan: satu baris tiap kasus ditolak saat verifikasi
export const add = async (caseId, reason, rejectedBy, rejectedAt) => {
  await db.query(
    "INSERT INTO case_rejections (id, case_id, reason, rejected_by, rejected_at) VALUES (?, ?, ?, ?, ?)",
    [uuidv4(), caseId, reason, rejectedBy, rejectedAt]
  );
};

export const getByCaseId = async (caseId) => {
  const [rows] = await db.query(
    `SELECT case_rejections.id, case_rejections.reason, case_rejections.rejected_at, users.name AS rejected_by_name
     FROM case_rejections
     LEFT JOIN users ON users.id = case_rejections.rejected_by
     WHERE case_rejections.case_id = ?
     ORDER BY case_rejections.rejected_at ASC`,
    [caseId]
  );
  return rows;
};

export const removeByCaseId = async (caseId) => {
  await db.query("DELETE FROM case_rejections WHERE case_id = ?", [caseId]);
};
