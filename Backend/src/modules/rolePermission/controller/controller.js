import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getAll = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const perPage = parseInt(req.query.per_page) || 10;
    const search = req.query.search || "";
    const role_id = req.query.role_id || "";
    const permission_id = req.query.permission_id || "";
    const { data, meta } = await service.getAll(page, perPage, search, role_id, permission_id);

    res.json({
      status: 200,
      success: true,
      message: "Sukses",
      data: data,
      meta: meta
    });

});

export const create = asyncHandler(async (req, res) => {
    const { role_id, permission_id } = req.body;
    const newData = await service.create(role_id, permission_id);

    res.json({
      message: "Data berhasil dibuat",
      data: newData,
    });
});

export const remove = asyncHandler(async (req, res) => {
    const { role_id, permission_id } = req.params;
    await service.remove(role_id, permission_id);

    res.json({ message: "Data berhasil dihapus" });
});

export const getRelations = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const data = await service.getRelations(id);

    res.json({ data: data });
});

export const assignRelations = asyncHandler(async (req, res) => {
    const { role_id } = req.params;
    const { items } = req.body;
    const data = await service.assignRelations(role_id, items);

    res.json({
      message: "Data berhasil diperbarui",
      data: data
    });
});