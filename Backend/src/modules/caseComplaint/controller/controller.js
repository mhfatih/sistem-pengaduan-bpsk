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
        const { complaint_type, complaint_date, complaint_time, complaint_location, complaint_loss, complaint_statement, complaint_receipt, complaint_witness, complaint_witness_relation, complaint_evidence } = req.body;

        const files = {
            complaint_receipt_file: req.files?.complaint_receipt_file?.[0]?.path,
            complaint_evidence_file: req.files?.complaint_evidence_file?.[0]?.path,
        };
        const removeFlags = {
            complaint_receipt_file: req.body.remove_complaint_receipt_file === "1",
            complaint_evidence_file: req.body.remove_complaint_evidence_file === "1",
        };

        const updatedData = await service.update(id, complaint_type, complaint_date, complaint_time, complaint_location, complaint_loss, complaint_statement, complaint_receipt, complaint_witness, complaint_witness_relation, complaint_evidence, req.user, files, removeFlags);

        res.json({
            message: "Data berhasil diperbarui",
            data: updatedData,
        });
});
