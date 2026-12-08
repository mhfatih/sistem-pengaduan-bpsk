import * as repo from "../repository/repository.js";
import * as rejectionRepo from "../repository/rejection.js";
import * as userRepo from "../../user/repository/repository.js";
import * as crRepo from "../../caseReported/repository/repository.js";
import * as courtRepo from "../../court/repository/repository.js";
import * as workAreaRepo from "../../workArea/repository/repository.js";
import { replaceFile, deleteFile } from "../../../utils/file.util.js";
import { readStoredBuffer, refExtension } from "../../../utils/storage.util.js";
import { buildVerificationPdf } from "../../../templates/regPdf.pdfkit.js";
import { v4 as uuidv4 } from "uuid";
import * as mailer from "./mailer.js";
import { getUserWorkAreaIds, assertOwnerOrWorkAreaAccess, assertWorkAreaAccess } from "../../../utils/access.util.js";
import { buildCsv } from "../../../utils/csv.util.js";

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Susun data kasus untuk template PDF; work_area opsional kalau kop kantor nggak dibutuhkan
export const buildPdfData = (caseData, reportedList = [], work_area = null) => ({
  caseNumber: caseData.case_number,
  status: caseData.status,
  verifiedAt: caseData.verified_at,
  workAreaName: caseData.work_area_name,
  workAreaAddress: work_area?.address || null,
  workAreaPhone: work_area?.phone || null,
  workAreaEmail: work_area?.email || null,
  reporter: {
    name: caseData.reporter_name,
    nik: caseData.reporter_nik,
    age: caseData.reporter_age,
    gender: caseData.reporter_gender,
    address: caseData.reporter_address,
    postal_code: caseData.reporter_postal_code,
    city_name: caseData.city_name,
    email: caseData.reporter_email,
    phone: caseData.reporter_phone,
  },
  reportedList: reportedList.map((item) => ({
    company: item.company,
    owner: item.owner,
    address: item.address,
    postal_code: item.postal_code,
    city_name: item.city_name,
    phone: item.phone,
    email: item.email,
  })),
  complaint: {
    type: caseData.complaint_type,
    date: caseData.complaint_date,
    time: caseData.complaint_time,
    location: caseData.complaint_location,
    receipt: caseData.complaint_receipt,
    witness: caseData.complaint_witness,
    witnessRelation: caseData.complaint_witness_relation,
    evidence: caseData.complaint_evidence,
    loss: caseData.complaint_loss,
    statement: caseData.complaint_statement,
  },
  chronology: caseData.chronology,
  demandType: caseData.demand_type,
});

export const getPublicStats = async () => repo.getPublicStats();

export const getAll = async (page, perPage, search, status, user, scope = "") => {
  const offset = (page - 1) * perPage;
  const work_areas = getUserWorkAreaIds(user);
  const data = await repo.getAll(perPage, offset, search, status, user.id, work_areas, scope);
  const total = await repo.countAll(search, status, user.id, work_areas, scope);

  return { data, meta: { total, per_page: perPage, current_page: page, first_page: 1, last_page: Math.ceil(total / perPage) } };
};

export const getById = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  assertOwnerOrWorkAreaAccess(user, data);

  const rejections = await rejectionRepo.getByCaseId(id);
  return { ...data, rejections };
};

export const create = async (user_id) => {
  const status = "Draft";
  const id = uuidv4();
  return repo.create(id, user_id, status);
};

export const send = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  assertOwnerOrWorkAreaAccess(user, data);

  const allowedStatus = ["Draft", "Rejected"];
  if (!allowedStatus.includes(data.status)) throw new Error("Invalid status");

  if (!data.city_id) throw new Error("Required field must be filled");

  // Kelengkapan 4 tahap juga dicek di server, bukan cuma di stepper frontend
  const reportedList = await crRepo.getAllByCaseId(id);
  const incomplete =
    !data.reporter_name || reportedList.length === 0 || !data.complaint_type || !data.chronology;
  if (incomplete) {
    throw new Error("Data pengaduan belum lengkap: pelapor, terlapor, pengaduan, dan kronologi wajib diisi");
  }

  const status = "Submitted";
  const submitted_at = new Date();

  await repo.send(id, status, submitted_at, user.id);
  const updatedData = await repo.getById(id);

  // Email dikirim tanpa await biar respons nggak nunggu SMTP

  // A. Email ke Pelapor (jika reporter_email tersedia)
  if (updatedData.reporter_email) {
    mailer
      .reporterSubmitted(updatedData.reporter_email, updatedData.reporter_name)
      .catch((err) => console.error("Gagal mengirim email ke pelapor:", err.message));
  }

  // B. Email ke Admin (semua user terverifikasi yang ke-assign ke work_area kasus ini)
  userRepo
    .getVerifiedEmailsByWorkArea(updatedData.work_area_id)
    .then((adminEmails) => {
      if (adminEmails.length > 0) {
        return Promise.allSettled(
          adminEmails.map((email) =>
            mailer.AdminSubmitted(
              email,
              updatedData.reporter_name,
              updatedData.complaint_type,
              updatedData.work_area_name // Passing nama work_area ke email template
            )
          )
        ).then((results) => {
          // Catat hasil per penerima supaya email admin yang tidak sampai mudah dilacak di log server.
          results.forEach((r, i) => {
            if (r.status === "rejected") console.error(`[mail] notifikasi aduan baru GAGAL dikirim ke ${adminEmails[i]}: ${r.reason?.message || r.reason}`);
          });
          console.log(`[mail] notifikasi aduan baru: ${results.filter((r) => r.status === "fulfilled").length}/${results.length} admin berhasil dikirim (${updatedData.work_area_name || updatedData.work_area_id})`);
        });
      }
      console.warn(`Tidak ada email admin terdaftar pada wilayah kerja: ${updatedData.work_area_id}`);
    })
    .catch((err) => console.error("Gagal mengirim email ke admin:", err.message));

  return updatedData;
};

export const verify = async (id, status, rejected_reason, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  const userWorkAreas = getUserWorkAreaIds(user);
  assertWorkAreaAccess(user, data, userWorkAreas);
  if (data.status !== "Submitted") throw new Error("Invalid status");

  const verified_at = new Date();
  const allowedStatus = ["Approved", "Rejected"];
  if (!allowedStatus.includes(status)) throw new Error("Invalid input status");

  let case_number = null;

  if (status === "Approved") {
    rejected_reason = null;

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const romanMonths = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
    const romanMonth = romanMonths[currentMonth - 1];

    if (!data.work_area_name) throw new Error("Nama wilayah kerja tidak ada pada data pengaduan");
    const formattedWorkArea = data.work_area_name.replace(/\s+/g, "").toUpperCase();

    const lastCaseNumber = await repo.getLastCaseNumber(currentYear);

    let nextSequence = 1;
    if (lastCaseNumber) {
      const match = lastCaseNumber.match(/^(\d+)/);
      if (match) {
        nextSequence = parseInt(match[1], 10) + 1;
      }
    }

    const paddedSequence = String(nextSequence).padStart(2, "0");
    case_number = `${paddedSequence}/REG/BPSK${formattedWorkArea}.BTN/${romanMonth}/${currentYear}`;
  } else if (status === "Rejected") {
    if (!rejected_reason || !rejected_reason.trim()) {
      throw new Error("Required field must be filled");
    }
  }

  await repo.verify(id, status, case_number, rejected_reason, verified_at, user.id);
  if (status === "Rejected") await rejectionRepo.add(id, rejected_reason.trim(), user.id, verified_at);
  const updatedData = await repo.getById(id);

  // Email hasil verifikasi tanpa await; PDF dibuat sekali lalu dipakai ulang buat semua penerima
  (async () => {
    let pdfBuffer = null;
    let reportedList = [];

    if (updatedData.status === "Approved") {
      try {
        reportedList = await crRepo.getAllByCaseId(updatedData.id);
        const work_area = await workAreaRepo.getById(updatedData.work_area_id).catch(() => null);
        const pdfData = buildPdfData(updatedData, reportedList, work_area);
        pdfBuffer = await buildVerificationPdf(pdfData);
      } catch (err) {
        console.error("Gagal membuat PDF berkas pengaduan:", err.message);
      }
    }

    const safeCaseNumber = (updatedData.case_number || "berkas").replace(/[\/\\?%*:|"<>]/g, "-");
    const pdfAttachment = pdfBuffer
      ? [{ filename: `Berkas-Pengaduan-${safeCaseNumber}.pdf`, content: pdfBuffer, contentType: "application/pdf" }]
      : [];

    if (updatedData.reporter_email) {
      try {
        await mailer.VerificationResult(updatedData.reporter_email, {
          reporterName: updatedData.reporter_name,
          status: updatedData.status,
          caseNumber: updatedData.case_number,
          rejectedReason: updatedData.rejected_reason,
          attachments: pdfAttachment,
        });
      } catch (err) {
        console.error("Gagal mengirim email hasil verifikasi ke pelapor:", err.message);
      }
    }

    // Terlapor tetap diberi tahu walau berkas PDF gagal dibuat (hanya lampiran yang dilewati); sebelumnya email terlapor ikut batal.
    if (updatedData.status === "Approved") {
      if (!pdfBuffer) console.warn(`[mail] PDF berkas tidak tersedia untuk kasus ${updatedData.id}; email terlapor dikirim tanpa lampiran`);
      const validReportedList = reportedList.filter(
        item => item.email && typeof item.email === "string" && item.email.trim() !== ""
      );
      if (validReportedList.length === 0) console.warn(`[mail] kasus ${updatedData.id} tidak punya terlapor dengan email; tidak ada email terlapor yang dikirim`);

      for (const reported of validReportedList) {
        try {
          await mailer.ReportedVerificationResult(reported.email, {
            companyName: reported.company,
            ownerName: reported.owner,
            companyAddress: reported.address,
            reporterName: updatedData.reporter_name,
            caseNumber: updatedData.case_number,
            attachments: pdfAttachment,
          });
          console.log(`[mail] email verifikasi terkirim ke terlapor ${reported.email}`);
        } catch (mailErr) {
          console.error(`[mail] Gagal mengirim email ke terlapor ${reported.email}:`, mailErr.message);
        }
      }
    }
  })();

  return updatedData;
};

// Hasil akhir kasus; loss_amount wajib untuk Perdamaian dan Gugatan Dikabulkan
const DECISIONS = ["Settlement", "Granted", "Rejected", "Dismissed"];
const DECISIONS_WITH_LOSS = ["Settlement", "Granted"];

export const complete = async (id, loss_amount, decision, user, files = {}) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  assertWorkAreaAccess(user, data);
  if (data.status !== "In Progress") throw new Error("Invalid status");

  // Divalidasi juga di server, bukan cuma di form (CompleteForm)
  if (!DECISIONS.includes(decision)) throw new Error("Hasil putusan wajib dipilih");
  if (DECISIONS_WITH_LOSS.includes(decision) && !loss_amount) throw new Error("Jumlah kerugian wajib diisi");
  if (!data.court_file && !files.court_file) throw new Error("Berkas putusan persidangan wajib diunggah");

  const completed_at = new Date();
  const status = "Completed";
  const court_file = replaceFile(data.court_file, files.court_file);

  await repo.complete(id, status, loss_amount || null, decision, court_file, completed_at, user.id);
  const updatedData = await repo.getById(id);

  // Kabari pelapor dan terlapor (tanpa await), lampirkan berkas putusan
  (async () => {
    try {
      const latestCourt = await courtRepo.getLatestCompletedByCaseId(id);
      const safeCaseNumber = (updatedData.case_number || "berkas").replace(/[\/\\?%*:|"<>]/g, "-");
      const attachments = court_file
        ? [{ filename: `Berkas-Putusan-${safeCaseNumber}${refExtension(court_file)}`, content: await readStoredBuffer(court_file) }]
        : [];

      if (updatedData.reporter_email) {
        try {
          await mailer.caseCompleted(updatedData.reporter_email, {
            reporterName: updatedData.reporter_name,
            caseNumber: updatedData.case_number,
            lossAmount: updatedData.loss_amount,
            decision: updatedData.decision,
            settlementMethod: latestCourt?.settlement_method,
            courtResult: latestCourt?.court_result,
            attachments,
          });
        } catch (err) {
          console.error("Gagal mengirim email penyelesaian kasus ke pelapor:", err.message);
        }
      }

      const reportedList = await crRepo.getAllByCaseId(id);
      const validReportedList = reportedList.filter(
        (item) => item.email && typeof item.email === "string" && item.email.trim() !== ""
      );

      for (const reported of validReportedList) {
        await sleep(1500);
        try {
          await mailer.reportedCaseCompleted(reported.email, {
            companyName: reported.company,
            ownerName: reported.owner,
            reporterName: updatedData.reporter_name,
            caseNumber: updatedData.case_number,
            lossAmount: updatedData.loss_amount,
            decision: updatedData.decision,
            settlementMethod: latestCourt?.settlement_method,
            courtResult: latestCourt?.court_result,
            attachments,
          });
        } catch (mailErr) {
          console.error(`Gagal mengirim email penyelesaian kasus ke terlapor ${reported.email}:`, mailErr.message);
        }
      }
    } catch (err) {
      console.error("Gagal mengirim email penyelesaian kasus:", err.message);
    }
  })();

  return updatedData;
};

export const withdraw = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  // Yang boleh mencabut cuma pelapor; admin hanya menerima email pencabutan
  if (data.user_id !== user.id) throw new Error("Forbidden");

  // Bisa dicabut: Diajukan, Disetujui, Diproses. Draf dihapus, Ditolak diperbaiki, Selesai/Dicabut sudah final
  if (!["Submitted", "Approved", "In Progress"].includes(data.status)) throw new Error("Invalid status");

  const withdrawn_at = new Date();
  const status = "Withdrawn";
  await repo.withdraw(id, status, withdrawn_at, user.id);
  const updatedData = await repo.getById(id);

  // Penerima email pencabutan tergantung status sebelum dicabut: Draft/Rejected pelapor saja, Submitted + admin, Approved/In Progress + terlapor
  const previousStatus = data.status;

  if (updatedData.reporter_email) {
    mailer
      .caseWithdrawn(updatedData.reporter_email, {
        reporterName: updatedData.reporter_name,
        caseNumber: updatedData.case_number,
      })
      .catch((err) => console.error("Gagal mengirim email pencabutan ke pelapor:", err.message));
  }

  if (previousStatus === "Submitted" || previousStatus === "Approved" || previousStatus === "In Progress") {
    userRepo
      .getVerifiedEmailsByWorkArea(updatedData.work_area_id)
      .then((adminEmails) => {
        if (adminEmails.length > 0) {
          return Promise.allSettled(
            adminEmails.map((email) =>
              mailer.AdminCaseWithdrawn(email, updatedData.reporter_name, updatedData.case_number, updatedData.work_area_name)
            )
          );
        }
      })
      .catch((err) => console.error("Gagal mengirim email pencabutan ke admin:", err.message));
  }

  if (previousStatus === "Approved" || previousStatus === "In Progress") {
    crRepo
      .getAllByCaseId(id)
      .then((reportedList) => {
        const validReportedList = reportedList.filter(
          (item) => item.email && typeof item.email === "string" && item.email.trim() !== ""
        );
        return Promise.allSettled(
          validReportedList.map((reported) =>
            mailer.ReportedCaseWithdrawn(reported.email, {
              companyName: reported.company,
              ownerName: reported.owner,
              reporterName: updatedData.reporter_name,
              caseNumber: updatedData.case_number,
            })
          )
        );
      })
      .catch((err) => console.error("Gagal mengirim email pencabutan ke terlapor:", err.message));
  }

  return updatedData;
};

export const remove = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  assertOwnerOrWorkAreaAccess(user, data);

  // Tanpa cases.delete cuma boleh hapus kasus Draft
  const canDeleteAnyStatus = user.permissions?.includes("cases.delete");
  if (!canDeleteAnyStatus && data.status !== "Draft") {
    throw new Error("Pengaduan hanya bisa dihapus saat masih berstatus Draft");
  }

  await repo.remove(id);

  // Berkas pribadi milik kasus ini (KTP, bukti, putusan) ikut dihapus dari penyimpanan.
  [data.reporter_ktp_file, data.reporter_contextual_file, data.complaint_receipt_file, data.complaint_evidence_file, data.court_file].forEach(deleteFile);
  return true;
};

// PDF digenerate ulang tiap diminta biar selalu sesuai data terbaru
export const generateCasePdf = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  assertOwnerOrWorkAreaAccess(user, data);

  if (!data.case_number) throw new Error("Berkas pengaduan belum tersedia -- pengaduan belum diverifikasi");

  const reportedList = await crRepo.getAllByCaseId(id);
  const work_area = await workAreaRepo.getById(data.work_area_id).catch(() => null);
  const pdfData = buildPdfData(data, reportedList, work_area);
  const buffer = await buildVerificationPdf(pdfData);

  return { buffer, caseNumber: data.case_number };
};

const STATUS_LABEL = { Draft: "Draf", Submitted: "Diajukan", Approved: "Disetujui", "In Progress": "Diproses", Completed: "Selesai", Withdrawn: "Dicabut", Rejected: "Ditolak" };
const DECISION_LABEL = { Settlement: "Perdamaian", Granted: "Gugatan Dikabulkan", Rejected: "Gugatan Ditolak", Dismissed: "Gugur" };
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const formatReportDate = (value) => {
  if (!value) return "";
  const text = String(value).slice(0, 10);
  const [y, m, d] = text.split("-");
  return y && m && d ? `${d}/${m}/${y}` : text;
};

// Laporan rekapitulasi pengaduan (CSV) untuk admin pada wilayah kerjanya sendiri.
export const exportReport = async (query, user) => {
  const dateFrom = query.date_from || "";
  const dateTo = query.date_to || "";
  if ((dateFrom && !ISO_DATE.test(dateFrom)) || (dateTo && !ISO_DATE.test(dateTo))) throw new Error("Format tanggal tidak valid (gunakan YYYY-MM-DD)");
  if (dateFrom && dateTo && dateFrom > dateTo) throw new Error("Tanggal awal tidak boleh setelah tanggal akhir");

  const rows = await repo.getReportRows({ work_areas: getUserWorkAreaIds(user), status: query.status, dateFrom, dateTo, workAreaId: query.work_area_id });
  const header = ["No", "Nomor Register", "Tanggal Masuk", "Nama Pelapor", "Terlapor", "Kabupaten/Kota", "Wilayah Kerja", "Jenis Pengaduan", "Status", "Jumlah Sidang", "Hasil Putusan", "Total Kerugian (Rp)", "Tanggal Selesai"];
  const body = rows.map((r, i) => [
    i + 1, r.case_number || "", formatReportDate(r.entered_at), r.reporter_name || "", r.reported_names || "", r.city_name || "", r.work_area_name || "",
    r.complaint_type || "", STATUS_LABEL[r.status] || r.status, r.hearing_count, DECISION_LABEL[r.decision] || "", r.loss_amount ?? "", formatReportDate(r.completed_at),
  ]);
  return { csv: buildCsv(header, body), total: rows.length };
};
