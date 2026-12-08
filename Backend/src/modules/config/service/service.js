import * as repo from "../repository/repository.js";
import { replaceFile } from "../../../utils/file.util.js";

export const get = async () => {
  const data = await repo.get();
  if (!data) throw new Error("Data not found");
  return data;
};

export const getPublic = async () => {
  const data = await repo.getPublic();
  if (!data) throw new Error("Data not found");
  return data;
};

export const update = async (name, description, contact_phone, contact_email, contact_hours, show_stats, files = {}, removeFlags = {}) => {
  const data = await repo.get();
  if (!data) throw new Error("Data not found");

  const auth_picture_file = replaceFile(data.auth_picture_file, files.auth_picture_file, removeFlags.auth_picture_file);
  const logo_file = replaceFile(data.logo_file, files.logo_file, removeFlags.logo_file);

  await repo.update(name, description, contact_phone, contact_email, contact_hours, show_stats, auth_picture_file, logo_file);
  return await repo.get();
};
