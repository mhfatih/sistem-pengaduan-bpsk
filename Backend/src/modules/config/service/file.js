import * as repo from "../repository/repository.js";

export const uploadPath = async (req, res, next) => {
  req.uploadPath = "config";
  req.uploadType = "upload"; // aset publik (logo, gambar latar login)
  next();
};

export const viewFile = async (field) => {
  const allowedFields = [
    "auth_picture_file",
    "logo_file"
  ];

  if (!allowedFields.includes(field)) {
    throw new Error("Field tidak valid");
  }

  const data = await repo.getPublic();
  if (!data) throw new Error("Data tidak ditemukan");

  const filePath = data[field];
  if (!filePath) throw new Error("File tidak ada");

  return filePath;
};