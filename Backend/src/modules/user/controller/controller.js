import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getAll = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const perPage = Math.max(1, parseInt(req.query.per_page) || 10);
    const search = req.query.search || "";
    const role_id = req.query.role_id || "";
    const work_area_id = req.query.work_area_id || "";
    const sort = String(req.query.sort || "");
    const { data, meta } = await service.getAll(page, perPage, search, role_id, work_area_id, sort);

    return res.json({ status: 200, success: true, message: "Sukses", data, meta });
});

export const getById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const data = await service.getById(id);
    return res.json({ message: "Berhasil mengambil data", data });
});

export const create = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    const newData = await service.create(name, email, password);
    return res.status(201).json({ message: "User berhasil dibuat", data: newData });
  } catch (err) {
    // Pesan validasi dari service, jadi 400 seperti endpoint lain di modul ini
    console.error("Gagal membuat user:", err.message);
    return res.status(400).json({ message: err.message });
  }
};

export const update = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, email, password } = req.body;
    const updatedData = await service.update(id, name, email, password);
    return res.json({ message: "Data berhasil diperbarui", data: updatedData });
});

export const remove = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await service.remove(id);
    return res.json({ message: "User berhasil dihapus" });
});
