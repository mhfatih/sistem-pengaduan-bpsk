import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getAll = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const perPage = parseInt(req.query.per_page) || 10;
    const search = req.query.search || "";
    const { data, meta } = await service.getAll(page, perPage, search);

    res.json({
      status: 200,
      success: true,
      message: "Sukses",
      data: data,
      meta: meta
    });

});

export const getById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const data = await service.getById(id);

    res.json({
      message: "Berhasil mengambil data",
      data: data,
    });
});

export const create = asyncHandler(async (req, res) => {
    const { module_id, parent_id, sort_order } = req.body;
    const newData = await service.create(module_id, parent_id, sort_order);

    res.json({
      message: "Data berhasil dibuat",
      data: newData,
    });
});

export const update = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { parent_id, sort_order } = req.body;
    const updatedData = await service.update(id, parent_id, sort_order);

    res.json({
      message: "Data berhasil diperbarui",
      data: updatedData,
    });
});

export const remove = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await service.remove(id);

    res.json({ message: "Data berhasil dihapus" });
});

export const getNavigation = asyncHandler(async (req, res) => {
    const data = await service.getNavigation();

    res.json({
      status: 200,
      success: true,
      message: "Sukses",
      data: data
    });
});