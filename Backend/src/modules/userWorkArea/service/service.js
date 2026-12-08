import * as repo from "../repository/repository.js";
import * as userRepo from "../../user/repository/repository.js";
import * as workAreaRepo from "../../workArea/repository/repository.js";
import { db } from "../../../config/database.js";

export const getAll = async (page, perPage, search, user_id, work_area_id) => {
  const offset = (page - 1) * perPage;
  const data = await repo.getAll(perPage, offset, search, user_id, work_area_id);
  const total = await repo.countAll(search, user_id, work_area_id);

  return { data, meta: { total, per_page: perPage, current_page: page, first_page: 1, last_page: Math.ceil(total / perPage) } };
};

export const create = async (user_id, work_area_id) => {
  const user = await userRepo.getById(user_id);
  if (!user) throw new Error("User not found");
  const work_area = await workAreaRepo.getById(work_area_id);
  if (!work_area) throw new Error("Wilayah kerja tidak ditemukan");

  return repo.create(user_id, work_area_id);
};

export const remove = async (user_id, work_area_id) => {
  const user = await userRepo.getById(user_id);
  if (!user) throw new Error("User not found");
  const work_area = await workAreaRepo.getById(work_area_id);
  if (!work_area) throw new Error("Wilayah kerja tidak ditemukan");
  const relation = await repo.checkRelations(user_id, work_area_id);
  if (!relation) throw new Error("Relation not found");

  await repo.remove(user_id, work_area_id);
  return true;
};

export const getRelations = async (user_id) => {
  const user = await userRepo.getById(user_id);
  if (!user) throw new Error("User not found");

  return repo.getRelations(user_id);
};

export const assignRelations = async (user_id, items = []) => {
  const user = await userRepo.getById(user_id);
  if (!user) throw new Error("User not found");

  const relations = [];
  const rows = [];

  for (const item of items) {
    relations.push(item.work_area_id);
    rows.push([user_id, item.work_area_id]);
  }

  // Transaction: kalau insert gagal, work_area lama nggak ikut hilang
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    await repo.deleteMany(user_id, relations, conn);
    await repo.insertMany(rows, conn);
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }

  return items;
};