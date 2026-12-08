import * as repo from "../repository/repository.js";
import * as moduleRepo from "../../module/repository/repository.js";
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

// parent_id nggak ber-FK, jadi keberadaannya dan potensi cycle dicek manual di sini
const assertNoCycle = async (id, parent_id) => {
  let current = parent_id;
  const seen = new Set();

  while (current) {
    if (current === id) {
      throw new Error("Parent menu tidak valid: akan membentuk struktur melingkar (menu tidak boleh jadi anak dari dirinya sendiri/turunannya)");
    }
    if (seen.has(current)) break; // data lama sudah melingkar, jangan sampai infinite loop di sini
    seen.add(current);

    const parentMenu = await repo.getById(current);
    if (!parentMenu) break;
    current = parentMenu.parent_id;
  }
};

export const create = async (module_id, parent_id, sort_order) => {
  if (!module_id) throw new Error("Module wajib diisi");

  const module = await moduleRepo.getById(module_id);
  if (!module) throw new Error("Module not found");

  // menus.module_id itu UNIQUE di DB -- 1 module cuma boleh muncul 1x di navigasi.
  const existingMenu = await repo.getByModuleId(module_id);
  if (existingMenu) throw new Error("Module ini sudah ada di navigasi menu");

  if (parent_id) {
    const parentMenu = await repo.getById(parent_id);
    if (!parentMenu) throw new Error("Parent menu not found");
  }

  const id = uuidv4();
  return repo.create(id, module_id, parent_id, sort_order);
};

export const update = async (id, parent_id, sort_order) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  if (parent_id) {
    const parentMenu = await repo.getById(parent_id);
    if (!parentMenu) throw new Error("Parent menu not found");
    await assertNoCycle(id, parent_id);
  }

  await repo.update(id, parent_id, sort_order);
  return await repo.getById(id);
};

export const remove = async (id) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  // parent_id nggak ber-FK; kalau parent dihapus tanpa cek, anaknya hilang dari sidebar
  const childCount = await repo.countChildren(id);
  if (childCount > 0) {
    throw new Error("Menu tidak bisa dihapus karena masih memiliki submenu. Pindahkan atau hapus submenu tersebut terlebih dahulu.");
  }

  await repo.remove(id);
  return true;
};

export const getNavigation = async () => {
  const menus = await repo.getAll(1000, 0, "");

  const map = {};
  const roots = [];

  for (const menu of menus) {
    menu.children = [];
    map[menu.id] = menu;
  }

  for (const menu of menus) {
    if (menu.parent_id) {
      const parent = map[menu.parent_id];
      if (parent) {
        parent.children.push(menu);
      }
    } else {
      roots.push(menu);
    }
  }

  return roots;
};
