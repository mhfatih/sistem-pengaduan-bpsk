import * as repo from "../repository/repository.js";
import { assertOwnerOrWorkAreaAccess } from "../../../utils/access.util.js";

export const getData = async (id, user) => {
  const data = await repo.getData(id);
  if (!data) throw new Error("Data not found");

  assertOwnerOrWorkAreaAccess(user, data);

  return data;
};

export const update = async (id, chronology, demand_type, user) => {
  const data = await repo.getData(id);
  if (!data) throw new Error("Data not found");

  const allowedStatus = ["Draft", "Rejected"];
  if (!allowedStatus.includes(data.status)) throw new Error("Invalid status");

  assertOwnerOrWorkAreaAccess(user, data);

  if (!demand_type) throw new Error("Tipe Tuntutan wajib dipilih minimal satu");
  if (!chronology) throw new Error("Kronologi kejadian wajib diisi");

  await repo.update(id, chronology, demand_type);
  return await repo.getData(id);
};
