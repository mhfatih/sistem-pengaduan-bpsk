import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getAll = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const perPage = parseInt(req.query.per_page) || 10;
    const { data, meta } = await service.getAll(page, perPage, req.query.search || "", req.query.work_area_id || "", req.query.role || "", req.user);

    res.json({ status: 200, success: true, message: "Sukses", data, meta });
});

export const getOptions = asyncHandler(async (req, res) => {
    const data = await service.getOptions(req.query.work_area_id || "", req.user);
    res.json({ message: "Berhasil mengambil data", data });
});

export const getById = asyncHandler(async (req, res) => {
    const data = await service.getById(req.params.id, req.user);
    res.json({ message: "Berhasil mengambil data", data });
});

export const create = asyncHandler(async (req, res) => {
    const { work_area_id, name, role, is_active, email, phone } = req.body;
    const data = await service.create(work_area_id, name, role, is_active, req.user, email, phone);
    res.json({ message: "Data berhasil dibuat", data });
});

export const update = asyncHandler(async (req, res) => {
    const { work_area_id, name, role, is_active, email, phone } = req.body;
    const data = await service.update(req.params.id, work_area_id, name, role, is_active, req.user, email, phone);
    res.json({ message: "Data berhasil diperbarui", data });
});

export const remove = asyncHandler(async (req, res) => {
    await service.remove(req.params.id, req.user);
    res.json({ message: "Data berhasil dihapus" });
});
