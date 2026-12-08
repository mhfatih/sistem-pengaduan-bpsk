import * as service from "../service/service.js";
import { sendStored } from "../../../utils/storage.util.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getAll = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const perPage = parseInt(req.query.per_page) || 10;
    const search = req.query.search || "";
    const case_id = req.query.case_id || "";
    const work_area_id = req.query.work_area_id || "";
    const status = req.query.status || "";
    const date_from = req.query.date_from || "";
    const date_to = req.query.date_to || "";
    const { data, meta } = await service.getAll(page, perPage, search, case_id, req.user, work_area_id, status, date_from, date_to);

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
    const { case_id, date, time, panel_officer_ids, clerk_officer_id } = req.body;
    const newData = await service.create(case_id, { date, time, panel_officer_ids, clerk_officer_id }, req.user);

    res.json({
      message: "Data berhasil dibuat",
      data: newData,
    });
});

export const update = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, date, time, settlement_method, court_result, reason, panel_officer_ids, clerk_officer_id, reporter_present, reported_present } = req.body;
    const updatedData = await service.update(id, status, date, time, settlement_method, court_result, reason, panel_officer_ids, clerk_officer_id, reporter_present, reported_present, req.user);

    res.json({
      message: "Data berhasil diperbarui",
      data: updatedData,
    });
});

export const schedule = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { date, time, panel_officer_ids, clerk_officer_id } = req.body;
    const updatedData = await service.schedule(id, date, time, panel_officer_ids, clerk_officer_id, req.user);

    res.json({
      message: "Data berhasil diperbarui",
      data: updatedData,
    });
});

export const result = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, settlement_method, court_result, reason, reporter_present, reported_present } = req.body;
    const updatedData = await service.result(id, status, settlement_method, court_result, reason, reporter_present, reported_present, req.user);

    res.json({
      message: "Data berhasil diperbarui",
      data: updatedData,
    });
});

export const uploadMinutes = asyncHandler(async (req, res) => {
    const { id } = req.params;
    // Format (PDF, JPG, PNG) dan ukuran maksimal 5 MB sudah dibatasi oleh middleware uploader.
    const data = await service.uploadMinutes(id, req.files?.minutes_file?.[0]?.path, req.user);

    res.json({ message: "Berita acara berhasil diunggah", data });
});

export const viewMinutes = asyncHandler(async (req, res) => {
    const ref = await service.viewMinutes(req.params.id, req.user);
    await sendStored(res, ref);
});

export const downloadSummons = asyncHandler(async (req, res) => {
    const { buffer, caseNumber, sessionNumber } = await service.getSummonsPdf(req.params.id, req.user);
    const safeCaseNumber = (caseNumber || "berkas").replace(/[\/\\?%*:|"<>]/g, "-");
    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="Surat-Panggilan-Sidang-${sessionNumber}-${safeCaseNumber}.pdf"`,
    });
    res.send(buffer);
});

export const remove = asyncHandler(async (req, res) => {
    const { id } = req.params;
    await service.remove(id, req.user);

    res.json({ message: "Data berhasil dihapus" });
});
