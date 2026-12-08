import * as repo from "../repository/repository.js";
import * as cityRepo from "../../city/repository/repository.js";
import * as userWorkAreaRepo from "../../userWorkArea/repository/repository.js";
import { v4 as uuidv4 } from "uuid";
import { getUserWorkAreaIds, hasPermission } from "../../../utils/access.util.js";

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

export const getAllPublic = async () => {
  return repo.getAllPublic();
};

export const getOptions = async () => {
  return repo.getOptions();
};

// Yang pegang izin work_areas.create dan work_areas.delete (Superadmin) boleh ubah semua wilayah; yang lain cuma wilayahnya sendiri
export const canManageAllWorkAreas = (user) => hasPermission(user, "work_areas.create") && hasPermission(user, "work_areas.delete");

const assertOwnWorkArea = (user, workAreaId) => {
  if (canManageAllWorkAreas(user)) return;
  const userWorkAreas = getUserWorkAreaIds(user);
  if (userWorkAreas.length > 0 && !userWorkAreas.includes(workAreaId)) {
    throw new Error("Anda tidak memiliki akses ke wilayah kerja ini");
  }
};

export const create = async (name, description, location, address, phone, email, postal_code, city_id) => {
  if (!name) throw new Error("Nama wajib diisi");

  const existing = await repo.getByName(name);
  if (existing) throw new Error("Nama wilayah kerja sudah digunakan");

  if (city_id) {
    const city = await cityRepo.getById(city_id);
    if (!city) throw new Error("Kabupaten/Kota kantor tidak ditemukan");
  }

  const id = uuidv4();
  return repo.create(id, name, description, location, address, phone, email, postal_code, city_id || null);
};

export const update = async (id, name, description, location, address, phone, email, postal_code, city_id, user) => {
  if (!name) throw new Error("Nama wajib diisi");

  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  assertOwnWorkArea(user, id);

  if (name !== data.name) {
    const existing = await repo.getByName(name);
    if (existing) throw new Error("Nama wilayah kerja sudah digunakan");
  }

  if (city_id) {
    const city = await cityRepo.getById(city_id);
    if (!city) throw new Error("Kabupaten/Kota kantor tidak ditemukan");
  }

  await repo.update(id, name, description, location, address, phone, email, postal_code, city_id || null);
  return await repo.getById(id);
};

// maps.app.goo.gl link pendek, koordinatnya baru ketahuan setelah redirect. Cuma dua host ini yang di-resolve (cegah SSRF)
const ALLOWED_SHORTLINK_HOSTS = ["maps.app.goo.gl", "goo.gl"];

export const resolveMapLink = async (url) => {
  if (!url) throw new Error("URL wajib diisi");

  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("URL tidak valid");
  }

  if (!ALLOWED_SHORTLINK_HOSTS.includes(parsed.hostname)) {
    throw new Error("Cuma link maps.app.goo.gl yang bisa di-resolve otomatis");
  }

  const response = await fetch(url, { redirect: "manual" });
  const resolvedUrl = response.headers.get("location");
  if (!resolvedUrl) {
    throw new Error("Gagal resolve link ini. Coba buka linknya di browser, salin URL lengkap dari address bar, lalu tempel di sini.");
  }

  return resolvedUrl;
};

export const remove = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  assertOwnWorkArea(user, id);

  // Hapus work_area bisa ikut melenyapkan city dan kasusnya (CASCADE), jadi dicek dulu
  const cityCount = await cityRepo.countByWorkArea(id);
  if (cityCount > 0) {
    throw new Error("Wilayah kerja tidak bisa dihapus karena masih memiliki kabupaten/kota di dalamnya. Hapus atau pindahkan kabupaten/kota tersebut terlebih dahulu.");
  }

  // user_work_areas CASCADE ke work_areas, user yang ditempatkan di sini bakal kehilangan penempatannya
  const userCount = await userWorkAreaRepo.countByWorkAreaId(id);
  if (userCount > 0) {
    throw new Error("Wilayah kerja tidak bisa dihapus karena masih ditempatkan pada satu atau lebih pengguna. Lepaskan penempatan wilayah tersebut terlebih dahulu.");
  }

  await repo.remove(id);
  return true;
};
