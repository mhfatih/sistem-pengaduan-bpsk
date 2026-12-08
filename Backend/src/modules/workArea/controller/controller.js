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

export const getAllPublic = asyncHandler(async (req, res) => {
    const data = await service.getAllPublic();

    res.json({
      message: "Berhasil mengambil data",
      data: data,
    });
});

export const getOptions = asyncHandler(async (req, res) => {
    const data = await service.getOptions();

    res.json({
      message: "Berhasil mengambil data",
      data: data,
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
    const { name, description, location, address, phone, email, postal_code, city_id } = req.body;
    const newData = await service.create(name, description, location, address, phone, email, postal_code, city_id);

    res.json({
      message: "Data berhasil dibuat",
      data: newData,
    });
});

export const update = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, description, location, address, phone, email, postal_code, city_id } = req.body;
    const updatedData = await service.update(id, name, description, location, address, phone, email, postal_code, city_id, req.user);

    res.json({
      message: "Data berhasil diperbarui",
      data: updatedData,
    });
});

export const resolveMapLink = asyncHandler(async (req, res) => {
    const { url } = req.query;
    const resolvedUrl = await service.resolveMapLink(url);

    res.json({
      message: "Berhasil resolve link",
      data: { resolvedUrl },
    });
});

export const remove = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await service.remove(id, req.user);

    res.json({ message: "Data berhasil dihapus" });
});
