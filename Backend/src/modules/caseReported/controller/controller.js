import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getAll = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const perPage = parseInt(req.query.per_page) || 10;
    const search = req.query.search || "";
    const case_id = req.query.case_id || "";
    const { data, meta } = await service.getAll(page, perPage, search, case_id, req.user);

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
    const data = await service.getById(id, req.user);

    res.json({
      message: "Berhasil mengambil data",
      data: data,
    });
});

export const create = asyncHandler(async (req, res) => {
    const { case_id, city_id, company, owner, address, postal_code, phone, email } = req.body;
    const newData = await service.create(case_id, city_id, company, owner, address, postal_code, phone, email, req.user);

    res.json({
      message: "Data berhasil dibuat",
      data: newData,
    });
});

export const update = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { city_id, company, owner, address, postal_code, phone, email } = req.body;
    const updatedData = await service.update(id, city_id, company, owner, address, postal_code, phone, email, req.user);

    res.json({
      message: "Data berhasil diperbarui",
      data: updatedData,
    });
});

export const remove = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await service.remove(id, req.user);

    res.json({ message: "Data berhasil dihapus" });
});

export const assignRelations = asyncHandler(async (req, res) => {
    const { case_id } = req.params;
    const { items } = req.body;
    const data = await service.assignRelations(case_id, items, req.user);

    res.json({
      message: "Data berhasil diperbarui",
      data: data
    });
});