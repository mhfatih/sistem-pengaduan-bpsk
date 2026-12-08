import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getData = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const data = await service.getData(id, req.user);

        res.json({
            message: "Berhasil mengambil data",
            data: data,
        });
});

export const update = asyncHandler(async (req, res) => {
        const { id } = req.params;
        const { chronology, demand_type } = req.body;
        const updatedData = await service.update(id, chronology, demand_type, req.user);

        res.json({
            message: "Data berhasil diperbarui",
            data: updatedData,
        });
});
