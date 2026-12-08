import * as repo from "../repository/repository.js";
import * as userRoleRepo from "../../userRole/repository/repository.js";
import { v4 as uuidv4 } from "uuid";

export const getAll = async (page, perPage, search) => {
  const offset = (page - 1) * perPage;

  const data = await repo.getAll(perPage, offset, search);
  const total = await repo.countAll(search);

  return { data, meta: { total, per_page: perPage, current_page: page, first_page: 1, last_page: Math.ceil(total / perPage) } };
};

export const getById = async (id) => {
    const data = await repo.getById(id);
    if (!data) throw new Error("Data not found");

    return data;
};

export const create = async (name, description) => {
    if (!name) throw new Error("Nama wajib diisi");

    const existing = await repo.getByName(name);
    if (existing) throw new Error("Nama role sudah digunakan");

    const id = uuidv4();
    return repo.create(id, name, description);
};

export const update = async (id, name, description) => {
    if (!name) throw new Error("Nama wajib diisi");

    const data = await repo.getById(id);
    if (!data) throw new Error("Data not found");

    if (name !== data.name) {
        const existing = await repo.getByName(name);
        if (existing) throw new Error("Nama role sudah digunakan");
    }

    await repo.update(id, name, description);
    return await repo.getById(id);
};

export const remove = async (id) => {
    const data = await repo.getById(id);
    if (!data) throw new Error("Data not found");

    // user_roles ON DELETE CASCADE ke roles, jadi hapus role harus dicek dulu
    const usersWithRole = await userRoleRepo.countByRoleId(id);
    if (usersWithRole > 0) {
        throw new Error("Role tidak bisa dihapus karena masih digunakan oleh satu atau lebih user. Lepaskan role ini dari user terkait terlebih dahulu.");
    }

    await repo.remove(id);
    return true;
};