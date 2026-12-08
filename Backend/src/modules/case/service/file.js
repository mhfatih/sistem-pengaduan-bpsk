import * as repo from "../repository/file.js";
import { assertOwnerOrWorkAreaAccess } from "../../../utils/access.util.js";

export const uploadPath = async (req, res, next) => {
  const { id } = req.params;
  req.uploadPath = `cases/${id}`;
  req.uploadType = "authenticated"; // berkas pribadi: tanpa URL publik
  next();
};

export const viewFile = async (id, field, user) => {
  const allowedFields = [
    "reporter_ktp_file",
    "reporter_contextual_file",
    "complaint_receipt_file",
    "complaint_evidence_file",
    "court_file"
  ];

  if (!allowedFields.includes(field)) {
    throw new Error("Field tidak valid");
  }

  const data = await repo.getFile(id);
  if (!data) throw new Error("Data tidak ditemukan");

  // Cek kepemilikan/wilayah seperti getById (sebelumnya KTP kasus orang lain bisa diunduh)
  assertOwnerOrWorkAreaAccess(user, data);

  const filePath = data[field];
  if (!filePath) throw new Error("File tidak ada");

  return filePath;
};