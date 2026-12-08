import * as service from "../service/admin.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const listKnowledge = asyncHandler(async (req, res) => {
  const data = await service.listKnowledge();
  res.json({ message: "Berhasil mengambil data", data });
});

export const createKnowledge = asyncHandler(async (req, res) => {
  const data = await service.createKnowledge(req.body, req.user.id);
  res.json({ message: "Data berhasil dibuat", data });
});

export const updateKnowledge = asyncHandler(async (req, res) => {
  const data = await service.updateKnowledge(req.params.id, req.body, req.user.id);
  res.json({ message: "Data berhasil diperbarui", data });
});

export const removeKnowledge = asyncHandler(async (req, res) => {
  await service.removeKnowledge(req.params.id);
  res.json({ message: "Data berhasil dihapus" });
});

export const listLogs = asyncHandler(async (req, res) => {
  const { data, meta } = await service.listLogs(
    parseInt(req.query.page) || 1,
    parseInt(req.query.per_page) || 10,
    req.query.search || "",
    req.query.status || ""
  );
  res.json({ message: "Berhasil mengambil data", data, meta });
});

export const removeLog = asyncHandler(async (req, res) => {
  await service.removeLog(req.params.id);
  res.json({ message: "Data berhasil dihapus" });
});
