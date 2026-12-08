import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";

export const getPublicStats = asyncHandler(async (req, res) => {
  const data = await service.getPublicStats();

  res.json({
    status: 200,
    success: true,
    message: "Sukses",
    data: data,
  });
});

export const getAll = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const perPage = parseInt(req.query.per_page) || 10;
    const search = req.query.search || "";
    const status = req.query.status || "";
    const { data, meta } = await service.getAll(page, perPage, search, status, req.user, req.query.scope || "");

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
    const { id: user_id } = req.user;
    const newData = await service.create(user_id);

    res.json({
      message: "Data berhasil dibuat",
      data: newData,
    });
});

export const send = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updatedData = await service.send(id, req.user);

    res.json({
      message: "Data berhasil diperbarui",
      data: updatedData,
    });
});

export const verify = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status, rejected_reason } = req.body;
    const updatedData = await service.verify(id, status, rejected_reason, req.user);

    res.json({
      message: "Data berhasil diperbarui",
      data: updatedData,
    });
});

export const complete = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { loss_amount, decision } = req.body

    const files = {
      court_file: req.files?.court_file?.[0]?.path,
    };

    const updatedData = await service.complete(id, loss_amount, decision, req.user, files);

    res.json({
      message: "Data berhasil diperbarui",
      data: updatedData,
    });
});

export const withdraw = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updatedData = await service.withdraw(id, req.user);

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

export const downloadPdf = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { buffer, caseNumber } = await service.generateCasePdf(id, req.user);

    const safeCaseNumber = (caseNumber || "berkas").replace(/[\/\\?%*:|"<>]/g, "-");

    res.set({
      "Content-Type": "application/pdf",
      // inline: PDF dibuka di tab baru seperti berkas putusan dan berita acara; nama berkas tetap dipakai saat disimpan dari penampil PDF
      "Content-Disposition": `inline; filename="Berkas-Pengaduan-${safeCaseNumber}.pdf"`,
    });
    res.send(buffer);
});

export const exportReport = asyncHandler(async (req, res) => {
  const { csv } = await service.exportReport(req.query, req.user);
  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="Laporan-Pengaduan-${stamp}.csv"`);
  res.send(csv);
});
