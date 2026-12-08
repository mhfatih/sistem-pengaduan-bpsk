import * as repo from "../repository/repository.js";
import * as workAreaRepo from "../../workArea/repository/repository.js";
import { v4 as uuidv4 } from "uuid";
import { getUserWorkAreaIds } from "../../../utils/access.util.js";
import { isValidEmail } from "../../../utils/validation.util.js";

// Peran petugas sidang: tiga unsur majelis (UU 8/1999 Pasal 49 ayat 3 dan Pasal 54 ayat 2) ditambah panitera
export const OFFICER_ROLES = ["Government", "Consumer", "Business", "Clerk"];

// Pengguna dengan penempatan wilayah (mis. Admin) cuma kelola petugas wilayahnya; tanpa wilayah (Superadmin) kelola semua
const assertWorkAreaAccess = (user, workAreaId) => {
  const work_areas = getUserWorkAreaIds(user);
  if (work_areas.length > 0 && !work_areas.includes(workAreaId)) {
    throw new Error("Anda tidak memiliki akses ke wilayah kerja ini");
  }
};

// Email dan nomor telepon bersifat opsional; kalau diisi, formatnya diperiksa. Kosong disimpan sebagai NULL.
const cleanContact = (email, phone) => {
  const cleanEmail = String(email || "").trim();
  const cleanPhone = String(phone || "").trim();
  if (cleanEmail && !isValidEmail(cleanEmail)) throw new Error("Format email tidak valid");
  if (cleanPhone && cleanPhone.replace(/\D/g, "").length < 10) throw new Error("No. Telepon minimal 10 digit");
  return { email: cleanEmail || null, phone: cleanPhone || null };
};

const validate = async (user, workAreaId, name, role) => {
  if (!workAreaId) throw new Error("Wilayah kerja wajib dipilih");
  if (!name || !String(name).trim()) throw new Error("Nama wajib diisi");
  if (!OFFICER_ROLES.includes(role)) throw new Error("Peran tidak valid");
  const work_area = await workAreaRepo.getById(workAreaId);
  if (!work_area) throw new Error("Wilayah kerja tidak ditemukan");
  assertWorkAreaAccess(user, workAreaId);
};

export const getAll = async (page, perPage, search, workAreaId, role, user) => {
  const offset = (page - 1) * perPage;
  const work_areas = getUserWorkAreaIds(user);
  const data = await repo.getAll(perPage, offset, search, work_areas, workAreaId, role);
  const total = await repo.countAll(search, work_areas, workAreaId, role);
  return { data, meta: { total, per_page: perPage, current_page: page, first_page: 1, last_page: Math.ceil(total / perPage) } };
};

export const getOptions = async (workAreaId, user) => {
  if (!workAreaId) throw new Error("Wilayah kerja wajib dipilih");
  assertWorkAreaAccess(user, workAreaId);
  return repo.getOptions(workAreaId);
};

export const getById = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");
  assertWorkAreaAccess(user, data.work_area_id);
  return data;
};

export const create = async (workAreaId, name, role, isActive, user, email, phone) => {
  await validate(user, workAreaId, name, role);
  const contact = cleanContact(email, phone);
  const cleanName = String(name).trim();
  if (await repo.getDuplicate(workAreaId, role, cleanName)) throw new Error("Petugas dengan nama dan peran yang sama sudah ada di wilayah ini");
  return repo.create(uuidv4(), workAreaId, cleanName, role, isActive === false || isActive === 0 || isActive === "0" ? 0 : 1, contact.email, contact.phone);
};

export const update = async (id, workAreaId, name, role, isActive, user, email, phone) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");
  assertWorkAreaAccess(user, data.work_area_id);
  await validate(user, workAreaId, name, role);
  const contact = cleanContact(email, phone);
  const cleanName = String(name).trim();
  if (await repo.getDuplicate(workAreaId, role, cleanName, id)) throw new Error("Petugas dengan nama dan peran yang sama sudah ada di wilayah ini");
  await repo.update(id, workAreaId, cleanName, role, isActive === false || isActive === 0 || isActive === "0" ? 0 : 1, contact.email, contact.phone);
  return repo.getById(id);
};

export const remove = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");
  assertWorkAreaAccess(user, data.work_area_id);
  // Petugas yang sudah tercatat pada persidangan tidak dihapus supaya arsip sidang tetap utuh; cukup dinonaktifkan.
  if ((await repo.countCourtUsage(id)) > 0) {
    throw new Error("Petugas sudah tercatat pada persidangan dan tidak dapat dihapus; nonaktifkan saja");
  }
  await repo.remove(id);
  return true;
};
