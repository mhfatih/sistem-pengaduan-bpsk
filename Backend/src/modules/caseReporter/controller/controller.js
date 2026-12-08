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
        const { city_id, reporter_name, reporter_age, reporter_gender, reporter_address, reporter_email, reporter_phone, reporter_postal_code, reporter_nik } = req.body;

        const files = {
            reporter_ktp_file: req.files?.reporter_ktp_file?.[0]?.path,
            reporter_contextual_file: req.files?.reporter_contextual_file?.[0]?.path,
        };
        const removeFlags = {
            reporter_ktp_file: req.body.remove_reporter_ktp_file === "1",
            reporter_contextual_file: req.body.remove_reporter_contextual_file === "1",
        };

        const updatedData = await service.update(id, city_id, reporter_name, reporter_age, reporter_gender, reporter_address, reporter_email, reporter_phone, reporter_postal_code, reporter_nik, req.user, files, removeFlags);

        res.json({
            message: "Data berhasil diperbarui",
            data: updatedData,
        });
});
