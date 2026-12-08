import * as repo from "../repository/repository.js";
import * as cityRepo from "../../city/repository/repository.js";
import { deleteStored } from "../../../utils/storage.util.js";

export const getProfile = async (user) => {
  const data = await repo.getById(user.id);
  if (!data) throw new Error("Data tidak ditemukan");
  return data;
};

export const updateProfile = async (user, { name, nik, age, gender, phone, address, postal_code, city_id }) => {
  if (!name || !name.trim()) throw new Error("Nama Lengkap wajib diisi");

  if (city_id) {
    const city = await cityRepo.getById(city_id);
    if (!city) throw new Error("Wilayah tidak ditemukan");
  } else {
    city_id = null;
  }

  if (age !== undefined && age !== null && age !== "" && isNaN(Number(age))) {
    throw new Error("Umur harus berupa angka");
  }

  if (phone && phone.replace(/\D/g, "").length < 10) {
    throw new Error("No. Telepon minimal 10 digit");
  }

  await repo.update(
    user.id,
    name.trim(),
    nik || null,
    age || null,
    gender || null,
    phone || null,
    address || null,
    postal_code || null,
    city_id
  );

  return await repo.getById(user.id);
};

// Foto profil disimpan sebagai berkas pribadi, ditampilkan lewat GET /profile/picture/:id (wajib login)
export const setPicture = async (user, file) => {
  if (!file) throw new Error("Pilih foto terlebih dahulu");
  if (!["image/jpeg", "image/png"].includes(file.mimetype)) {
    await deleteStored(file.path);
    throw new Error("Foto profil harus berformat JPG atau PNG");
  }
  const previous = await repo.getPicture(user.id);
  await repo.setPicture(user.id, file.path);
  // Penghapusan foto lama tidak perlu ditunggu pengguna (hanya pembersihan di Cloudinary; kegagalannya sudah dicatat).
  if (previous) deleteStored(previous);
  return { profile_picture: file.path };
};

export const removePicture = async (user) => {
  const previous = await repo.getPicture(user.id);
  await repo.setPicture(user.id, null);
  if (previous) deleteStored(previous);
};

export const getPictureRef = async (id) => {
  const ref = await repo.getPicture(id);
  if (!ref) throw new Error("Foto profil tidak ditemukan");
  return ref;
};
