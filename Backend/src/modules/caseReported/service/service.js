import * as repo from "../repository/repository.js";
import * as caseRepo from "../../case/repository/repository.js";
import * as cityRepo from "../../city/repository/repository.js";
import { v4 as uuidv4 } from "uuid";
import { db } from "../../../config/database.js";
import { getUserWorkAreaIds, assertOwnerOrWorkAreaAccess, assertWorkAreaAccess } from "../../../utils/access.util.js";

export const getAll = async (page, perPage, search, case_id, user) => {
  const offset = (page - 1) * perPage;
  const work_areas = getUserWorkAreaIds(user);
  const data = await repo.getAll(perPage, offset, search, case_id, user.id, work_areas);
  const total = await repo.countAll(search, case_id, user.id, work_areas);

  return { data, meta: { total, per_page: perPage, current_page: page, first_page: 1, last_page: Math.ceil(total / perPage) } };
};

export const getById = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  const cases = await caseRepo.getById(data.case_id);
  assertOwnerOrWorkAreaAccess(user, cases);

  return data;
};

// Semua field wajib kecuali email/phone, tapi minimal salah satunya harus diisi
const assertReportedFields = (company, owner, address, postal_code, phone, email) => {
  if (!company || !company.trim()) throw new Error("Nama Perusahaan / Instansi wajib diisi");
  if (!owner || !owner.trim()) throw new Error("Nama Pemilik / Terlapor wajib diisi");
  if ((!email || !email.trim()) && (!phone || !phone.trim())) throw new Error("Isi salah satu: Email atau No. Telepon");
  if (phone && phone.trim() && phone.replace(/\D/g, "").length < 10) throw new Error("No. Telepon minimal 10 digit");
  if (!postal_code || !postal_code.trim()) throw new Error("Kode Pos wajib diisi");
  if (!address || !address.trim()) throw new Error("Alamat Lengkap wajib diisi");
};

export const create = async (case_id, city_id, company, owner, address, postal_code, phone, email, user) => {
  const cases = await caseRepo.getById(case_id);
  if (!cases) throw new Error("Case not found");

  assertWorkAreaAccess(user, cases);
  const allowedStatus = ["Draft", "Rejected"];
  if (!allowedStatus.includes(cases.status)) throw new Error("Invalid status");

  assertReportedFields(company, owner, address, postal_code, phone, email);

  const id = uuidv4();
  return repo.create(id, case_id, city_id, company, owner, address, postal_code, phone, email);
};

export const update = async (id, city_id, company, owner, address, postal_code, phone, email, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  assertWorkAreaAccess(user, data);
  const allowedStatus = ["Draft", "Rejected"];
  if (!allowedStatus.includes(data.status)) throw new Error("Invalid status");

  assertReportedFields(company, owner, address, postal_code, phone, email);

  await repo.update(id, city_id, company, owner, address, postal_code, phone, email);
  return await repo.getById(id);
};

export const remove = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  assertWorkAreaAccess(user, data);
  const allowedStatus = ["Draft", "Rejected"];
  if (!allowedStatus.includes(data.status)) throw new Error("Invalid status");

  await repo.remove(id);
  return true;
};

export const assignRelations = async (case_id, items = [], user) => {
  const cases = await caseRepo.getById(case_id);
  if (!cases) throw new Error("Case not found");

  // Cek kepemilikan/wilayah juga di sini, kalau nggak case orang lain bisa ditimpa
  assertOwnerOrWorkAreaAccess(user, cases);

  const allowedStatus = ["Draft", "Rejected"];
  if (!allowedStatus.includes(cases.status)) throw new Error("Invalid status");

  const relations = [];
  const rows = [];

  for (const item of items) {
    assertReportedFields(item.company, item.owner, item.address, item.postal_code, item.phone, item.email);
    const city = await cityRepo.getById(item.city_id);
    if (!city) throw new Error("Kabupaten/Kota tidak ditemukan");
    const id = item.id || uuidv4();
    relations.push(id);
    rows.push([id, case_id, item.sort_order, item.city_id, item.company, item.owner, item.address, item.postal_code, item.phone, item.email]);
  }

  // Transaction: kalau insert gagal, data terlapor lama nggak ikut hilang
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await repo.deleteMany(case_id, relations, conn);
    await repo.insertMany(rows, conn);
    await caseRepo.touch(case_id, conn);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return items;
};