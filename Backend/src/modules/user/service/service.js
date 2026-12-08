import * as repo from "../repository/repository.js";
import * as userRoleRepo from "../../userRole/repository/repository.js";
import * as userWorkAreaRepo from "../../userWorkArea/repository/repository.js";
import * as rolePermissionRepo from "../../rolePermission/repository/repository.js";
import * as roleRepo from "../../role/repository/repository.js";
import { v4 as uuidv4 } from "uuid";
import bcrypt from "bcryptjs";
import { isValidEmail, isValidPassword, MIN_PASSWORD_LENGTH } from "../../../utils/validation.util.js";

// Role bawaan buat user baru, sama seperti alur self-register (auth/service.js)
const DEFAULT_ROLE_NAME = "User";

export const getAll = async (page, perPage, search, role_id, work_area_id, sort) => {
  const offset = (page - 1) * perPage;
  const data = await repo.getAll(perPage, offset, search, role_id, work_area_id, sort);
  const total = await repo.countAll(search, role_id, work_area_id);

  return { data, meta: { total, per_page: perPage, current_page: page, first_page: 1, last_page: Math.ceil(total / perPage) } };
};

export const getById = async (id) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data tidak ditemukan");
  const { password, ...safeData } = data;
  return safeData;
};

export const create = async (name, email, password) => {
  if (!name) throw new Error("Name wajib diisi");
  if (!email) throw new Error("Email wajib diisi");
  if (!isValidEmail(email)) throw new Error("Format email tidak valid");
  if (!password) throw new Error("Password wajib diisi");
  if (!isValidPassword(password)) throw new Error(`Password minimal ${MIN_PASSWORD_LENGTH} karakter`);

  const data = await repo.getByEmail(email);
  if (data) throw new Error("Email sudah terdaftar");
  const hashedPassword = await bcrypt.hash(password, 10);
  const id = uuidv4();

  await repo.create(id, name, email, hashedPassword, 1);

  // Akun buatan admin otomatis dapat role default User
  const defaultRole = await roleRepo.getByName(DEFAULT_ROLE_NAME);
  if (defaultRole) {
    await userRoleRepo.create(id, defaultRole.id);
  } else {
    console.warn(`Role default "${DEFAULT_ROLE_NAME}" tidak ditemukan, user baru dibuat tanpa role.`);
  }

  return { id, name, email };
};

export const update = async (id, name, email, password) => {
  if (!name) throw new Error("Name tidak boleh kosong");
  if (!email) throw new Error("Email tidak boleh kosong");
  if (!isValidEmail(email)) throw new Error("Format email tidak valid");
  const data = await repo.getById(id);
  if (!data) throw new Error("Data tidak ditemukan");

  if (email !== data.email) {
    const emailUsed = await repo.getByEmail(email);
    if (emailUsed) throw new Error("Email sudah digunakan");
  }

  let hashedPassword = data.password;
  if (password) {
    if (!isValidPassword(password)) throw new Error(`Password minimal ${MIN_PASSWORD_LENGTH} karakter`);
    hashedPassword = await bcrypt.hash(password, 10);
  }
  await repo.update(id, name, email, hashedPassword);
  return { id, name, email };
};

export const remove = async (id) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("User tidak ditemukan");

  const relatedCases = await repo.countRelatedCases(id);
  if (relatedCases > 0) {
    throw new Error("User tidak bisa dihapus karena masih terkait dengan data kasus (sebagai pelapor/verifikator/petugas). Alihkan kasus tersebut ke user lain terlebih dahulu.");
  }

  await repo.remove(id);
  return true;
};

export const getAuth = async (id) => {
  const [data, roles, work_areas] = await Promise.all([
    repo.getById(id),
    userRoleRepo.getRelations(id),
    userWorkAreaRepo.getRelations(id),
  ]);
  if (!data) throw new Error("Data tidak ditemukan");

  const permissionPromises = roles.map((role) => rolePermissionRepo.getRelations(role.role_id));
  const permissionsDataResults = await Promise.all(permissionPromises);
  const uniquePermissionsSet = new Set();
  permissionsDataResults.forEach((permissionRows) => {
    permissionRows.forEach((row) => {
      if (row.permission_name) {
        uniquePermissionsSet.add(row.permission_name);
      }
    });
  });
  const permissions = Array.from(uniquePermissionsSet);

  const { password, ...safeData } = data;
  return { ...safeData, has_password: Boolean(password), roles, work_areas, permissions };
};