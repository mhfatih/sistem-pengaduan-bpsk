import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getAll = asyncHandler(async (req, res) => {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const perPage = Math.max(1, parseInt(req.query.per_page) || 10);
    const search = req.query.search || "";
    const user_id = req.query.user_id || "";
    const work_area_id = req.query.work_area_id || "";
    const { data, meta } = await service.getAll(page, perPage, search, user_id, work_area_id);

    res.json({
      status: 200,
      success: true,
      message: "Sukses",
      data: data,
      meta: meta
    });

});

export const create = asyncHandler(async (req, res) => {
    const { user_id, work_area_id } = req.body;
    const newData = await service.create(user_id, work_area_id);

    res.json({
      message: "Data berhasil dibuat",
      data: newData,
    });
});

export const remove = asyncHandler(async (req, res) => {
    const { user_id, work_area_id } = req.params;
    await service.remove(user_id, work_area_id);

    res.json({ message: "Data berhasil dihapus" });
});

export const getRelations = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const data = await service.getRelations(id);

    res.json({ data: data });
});

export const assignRelations = asyncHandler(async (req, res) => {
    const { user_id } = req.params;
    const { items } = req.body;
    const data = await service.assignRelations(user_id, items);

    res.json({
      message: "Data berhasil diperbarui",
      data: data
    });
});