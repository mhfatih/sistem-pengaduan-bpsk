import * as repo from "../repository/repository.js";
import * as cityRepo from "../../city/repository/repository.js";
import { replaceFile } from "../../../utils/file.util.js";
import { assertOwnerOrWorkAreaAccess } from "../../../utils/access.util.js";

export const getData = async (id, user) => {
  const data = await repo.getData(id);
  if (!data) throw new Error("Data not found");

  assertOwnerOrWorkAreaAccess(user, data);

  return data;
};

export const update = async (id, city_id, reporter_name, reporter_age, reporter_gender, reporter_address, reporter_email, reporter_phone, reporter_postal_code, reporter_nik, user, files = {}, removeFlags = {}) => {
  const data = await repo.getData(id);
  if (!data) throw new Error("Data not found");
  const city = await cityRepo.getById(city_id);
  if (!city) throw new Error("Kabupaten/Kota tidak ditemukan");

  const allowedStatus = ["Draft", "Rejected"];
  if (!allowedStatus.includes(data.status)) throw new Error("Invalid status");

  assertOwnerOrWorkAreaAccess(user, data);

  // Pengguna biasa cuma boleh pakai email akunnya yang sudah terverifikasi; petugas bebas
  const canEditEmail = (user.permissions || []).includes("cases.update");
  if (!canEditEmail) reporter_email = user.email;

  const willHaveKtpFile = files.reporter_ktp_file || (data.reporter_ktp_file && !removeFlags.reporter_ktp_file);

  // Semua field wajib kecuali reporter_contextual_file; dicek di server juga, bukan cuma di frontend
  if (!reporter_nik) throw new Error("NIK Pelapor wajib diisi");
  if (!/^\d{16}$/.test(reporter_nik)) throw new Error("NIK Pelapor harus 16 digit angka");
  if (!reporter_name) throw new Error("Nama Pelapor wajib diisi");
  if (!reporter_age) throw new Error("Umur wajib diisi");
  if (!reporter_gender) throw new Error("Jenis Kelamin wajib dipilih");
  if (!reporter_email) throw new Error("Alamat Email wajib diisi");
  if (!reporter_phone) throw new Error("No. Telepon wajib diisi");
  if (reporter_phone.replace(/\D/g, "").length < 10) throw new Error("No. Telepon minimal 10 digit");
  if (!reporter_postal_code) throw new Error("Kode Pos wajib diisi");
  if (!reporter_address) throw new Error("Alamat Lengkap wajib diisi");
  if (!willHaveKtpFile) throw new Error("Berkas KTP wajib diunggah");

  const reporter_ktp_file = replaceFile(data.reporter_ktp_file, files.reporter_ktp_file, removeFlags.reporter_ktp_file);
  const reporter_contextual_file = replaceFile(data.reporter_contextual_file, files.reporter_contextual_file, removeFlags.reporter_contextual_file);

  await repo.update(id, city_id, reporter_name, reporter_age, reporter_gender, reporter_address, reporter_email, reporter_phone, reporter_postal_code, reporter_nik, reporter_ktp_file, reporter_contextual_file);
  return await repo.getData(id);
};
