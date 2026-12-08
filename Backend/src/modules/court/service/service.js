import * as repo from "../repository/repository.js";
import * as caseRepo from "../../case/repository/repository.js";
import * as crRepo from "../../caseReported/repository/repository.js";
import * as workAreaRepo from "../../workArea/repository/repository.js";
import * as officerRepo from "../../officer/repository/repository.js";
import { v4 as uuidv4 } from "uuid";
import * as mailer from "./mailer.js";
import { getUserWorkAreaIds, assertOwnerOrWorkAreaAccess, assertWorkAreaAccess } from "../../../utils/access.util.js";
import { replaceFile, deleteFile } from "../../../utils/file.util.js";
import { addWorkingDays } from "../../../utils/workingDays.util.js";
import { buildSummonsPdf } from "../../../templates/summonsPdf.pdfkit.js";
import { buildVerificationPdf } from "../../../templates/regPdf.pdfkit.js";
import { buildPdfData } from "../../case/service/service.js";

const STATUS_ID = { Rescheduled: "Dijadwalkan Ulang", Cancelled: "Dibatalkan" };
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Majelis ganjil, minimal 3 orang dari unsur pemerintah, konsumen, pelaku usaha (UU 8/1999 Pasal 54 ayat 2); ketua dari unsur pemerintah
const PANEL_ROLES = ["Government", "Consumer", "Business"];

const cleanIds = (value) => {
  if (value === undefined) return undefined;
  const list = Array.isArray(value) ? value : value ? [value] : [];
  return [...new Set(list.map((v) => String(v).trim()).filter(Boolean))];
};

const resolveOfficers = async (cases, panelInput, clerkInput, assignedIds = []) => {
  const assigned = new Set(assignedIds);
  const checkOfficer = (o, label) => {
    if (!o) throw new Error(`${label} tidak ditemukan pada Daftar Petugas`);
    if (o.work_area_id !== cases.work_area_id) throw new Error(`${label} bukan petugas pada wilayah kerja perkara ini`);
    if (!o.is_active && !assigned.has(o.id)) throw new Error(`${o.name} sudah tidak aktif`);
  };

  let panel = cleanIds(panelInput);
  if (panel !== undefined && panel.length > 0) {
    if (panel.length < 3 || panel.length % 2 === 0) throw new Error("Jumlah anggota majelis harus ganjil dan minimal 3 orang");
    const officers = await officerRepo.getByIds(panel);
    const map = new Map(officers.map((o) => [o.id, o]));
    for (const id of panel) {
      const o = map.get(id);
      checkOfficer(o, "Anggota majelis");
      if (!PANEL_ROLES.includes(o.role)) throw new Error(`${o.name} bukan anggota majelis (peran Panitera tidak dapat menjadi anggota majelis)`);
    }
    if (map.get(panel[0]).role !== "Government") throw new Error("Ketua majelis harus berasal dari unsur pemerintah");
    for (const role of PANEL_ROLES) {
      if (!panel.some((id) => map.get(id).role === role)) throw new Error("Majelis harus memuat unsur pemerintah, konsumen, dan pelaku usaha");
    }
  }
  if (panel !== undefined && panel.length === 0) panel = [];

  let clerk = clerkInput === undefined ? undefined : clerkInput ? String(clerkInput).trim() || null : null;
  if (clerk) {
    const [o] = await officerRepo.getByIds([clerk]);
    checkOfficer(o, "Panitera");
    if (o.role !== "Clerk") throw new Error(`${o.name} bukan panitera`);
  }
  return { panel, clerk };
};

const toFlag = (value) => {
  if (value === true || value === "true" || value === 1 || value === "1") return 1;
  if (value === false || value === "false" || value === 0 || value === "0") return 0;
  return null;
};

// Sidang yang gagal karena salah satu atau kedua pihak tidak hadir (status Absent). Kepmenperindag 350/MPP/Kep/12/2001
// Pasal 36: majelis memberi kesempatan terakhir pada sidang ke-II (paling lambat 5 hari kerja setelah sidang I), dan bila
// pada sidang ke-II konsumen tidak hadir gugatan gugur, bila pelaku usaha tidak hadir gugatan dikabulkan. Karena itu
// status ini hanya dipakai satu kali per perkara; ketidakhadiran pada sidang ke-II langsung diputus lewat status Selesai.
const SECOND_HEARING_WORKING_DAYS = 5;
// Sidang pertama paling lambat hari kerja ke-7 sejak permohonan diterima (Pasal 26 ayat 3) dan seluruh penyelesaian
// paling lambat 21 hari kerja (Pasal 38). Dasar hitung: tanggal pengaduan diajukan; bila tidak tercatat, tanggal disetujui.
const FIRST_HEARING_WORKING_DAYS = 7;
const SETTLEMENT_WORKING_DAYS = 21;

const assertAbsentRules = async (data, reporterFlag, reportedFlag) => {
  if (reporterFlag === null || reportedFlag === null) throw new Error("Kehadiran pelapor dan terlapor wajib dicatat");
  if (reporterFlag === 1 && reportedFlag === 1) throw new Error("Status Tidak Hadir hanya untuk sidang yang salah satu atau kedua pihaknya tidak hadir");
  if ((await repo.countAbsentByCaseId(data.case_id, data.id)) > 0) {
    throw new Error("Ketidakhadiran pada sidang kedua langsung diputus (Pasal 36 ayat 3 Kepmenperindag 350/MPP/Kep/12/2001); pilih status Selesai dan catat hasilnya");
  }
};

const absentReason = (reporterFlag, reportedFlag) => {
  if (reporterFlag === 0 && reportedFlag === 0) return "Pelapor dan terlapor tidak hadir";
  return reporterFlag === 0 ? "Pelapor tidak hadir" : "Terlapor tidak hadir";
};

// Kunci tanggal "YYYY-MM-DD" dan jam "HH:mm" supaya data lama (objek Date/teks) bisa dibandingkan dengan input baru.
const dayKey = (d) => {
  if (!d) return "";
  if (d instanceof Date) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  return String(d).slice(0, 10);
};
const timeKey = (t) => String(t || "").slice(0, 5);

// Jadwal boleh diatur mulai hari ini (yang dibandingkan hanya tanggalnya, bukan jam).
const todayKey = () => dayKey(new Date());
const assertNotPast = (date) => {
  if (dayKey(date) < todayKey()) throw new Error("Schedule date cannot be in the past");
};

const MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const idDate = (key) => {
  const [y, m, d] = String(key).slice(0, 10).split("-").map(Number);
  return `${d} ${MONTHS_ID[m - 1]} ${y}`;
};

// Peringatan batas waktu untuk sebuah jadwal sidang (hanya peringatan; hari libur nasional tidak tercatat di sistem,
// jadi jadwal tetap disimpan). `isFirstHearing` benar bila ini sidang pertama perkara tersebut.
const scheduleDeadlineWarnings = (cases, date, isFirstHearing) => {
  const base = cases.submitted_at || cases.verified_at;
  if (!base || !date) return [];
  const warnings = [];
  const first = addWorkingDays(base, FIRST_HEARING_WORKING_DAYS);
  if (isFirstHearing && dayKey(date) > first) {
    warnings.push(`Sidang pertama seharusnya paling lambat hari kerja ke-${FIRST_HEARING_WORKING_DAYS} sejak pengaduan diterima, yaitu ${idDate(first)} (Pasal 26 ayat 3 Kepmenperindag 350/MPP/Kep/12/2001).`);
  }
  const last = addWorkingDays(base, SETTLEMENT_WORKING_DAYS);
  if (dayKey(date) > last) {
    warnings.push(`Jadwal ini melewati batas penyelesaian ${SETTLEMENT_WORKING_DAYS} hari kerja sejak pengaduan diterima, yaitu ${idDate(last)} (Pasal 38 Kepmenperindag 350/MPP/Kep/12/2001).`);
  }
  return warnings;
};

// Metode penyelesaian (konsiliasi, mediasi, arbitrase) dipilih para pihak dan bukan proses berjenjang
// (Kepmenperindag 350/MPP/Kep/12/2001 Pasal 4), jadi satu pengaduan hanya memakai satu metode pada semua sidangnya.
const assertSingleMethod = async (data, method) => {
  const existing = await repo.getSettlementMethodByCaseId(data.case_id, data.id);
  if (existing && method && existing !== method) {
    throw new Error(`Metode penyelesaian pengaduan ini sudah ${existing} dan tidak dapat diganti (Pasal 4 Kepmenperindag 350/MPP/Kep/12/2001)`);
  }
};

const OFFICER_ROLE_LABEL = { Government: "Unsur Pemerintah", Consumer: "Unsur Konsumen", Business: "Unsur Pelaku Usaha", Clerk: "Panitera" };

// Surat panggilan sidang (PDF) untuk pelapor, terlapor, anggota majelis, dan panitera. Dilampirkan pada email jadwal dan
// penugasan, serta dapat diunduh admin (semua surat dalam satu berkas). Kepmenperindag 350/MPP/Kep/12/2001 Pasal 26 dan 36.
const safeName = (value) => String(value || "berkas").replace(/[\/\\?%*:|"<>]/g, "-");
const pdfAttachment = (filename, content) => ({ filename, content, contentType: "application/pdf" });

const dutyLabel = (o) => {
  if (o.duty === "Clerk") return "Panitera";
  const unsur = OFFICER_ROLE_LABEL[o.role] || "Majelis";
  return o.duty === "Chair" ? `Ketua Majelis (${unsur})` : `Anggota Majelis (${unsur})`;
};

const buildSummonsContext = async (cases, hearing) => {
  const [work_area, reportedList, previousStatus] = await Promise.all([
    workAreaRepo.getById(cases.work_area_id).catch(() => null),
    crRepo.getAllByCaseId(cases.id).catch(() => []),
    hearing.session_number > 1 ? repo.getSessionStatus(cases.id, hearing.session_number - 1).catch(() => null) : null,
  ]);
  const officers = hearing.officers || [];
  const clerkOfficer = officers.find((o) => o.duty === "Clerk") || null;
  const panelOfficers = officers.filter((o) => o.duty !== "Clerk");
  const base = {
    caseNumber: cases.case_number,
    sessionNumber: hearing.session_number,
    date: dayKey(hearing.date),
    time: hearing.time,
    workAreaName: work_area?.name || cases.work_area_name,
    workAreaAddress: work_area?.address || null,
    workAreaPhone: work_area?.phone || null,
    workAreaEmail: work_area?.email || null,
    officeAddress: work_area?.address ? `${work_area.name ? `${work_area.name} - ` : ""}${work_area.address}` : null,
    reporterName: cases.reporter_name,
    companies: reportedList.map((r) => r.company).filter(Boolean),
    panel: panelOfficers.map((o) => o.name),
    clerk: clerkOfficer ? clerkOfficer.name : null,
    lastChance: previousStatus === "Absent",
    issuedAt: new Date().toISOString(),
  };
  return { cases, work_area, reportedList, panelOfficers, clerkOfficer, base };
};

const reporterLetter = (ctx) => ({ ...ctx.base, recipient: "reporter", addressee: { name: ctx.cases.reporter_name, address: ctx.cases.reporter_address } });
const reportedLetter = (ctx, item) => ({
  ...ctx.base,
  recipient: "reported",
  company: item.company,
  hasCopy: ctx.base.sessionNumber === 1,
  addressee: { name: item.owner ? `Bapak/Ibu ${item.owner}` : "Pimpinan / Pengurus", company: item.company, address: item.address },
});
const officerLetter = (ctx, o) => ({ ...ctx.base, recipient: "officer", duty: dutyLabel(o), addressee: { name: o.name, role: dutyLabel(o) } });

// Salinan berkas pengaduan yang menyertai surat panggilan pelaku usaha pada sidang pertama (Pasal 26 ayat 1).
const copyOfComplaintAttachment = async (ctx) => {
  if (ctx.base.sessionNumber !== 1 || !ctx.cases.case_number) return [];
  try {
    const buffer = await buildVerificationPdf(buildPdfData(ctx.cases, ctx.reportedList, ctx.work_area));
    return [pdfAttachment(`Berkas-Pengaduan-${safeName(ctx.cases.case_number)}.pdf`, buffer)];
  } catch (err) {
    console.error("Gagal membuat salinan berkas pengaduan untuk surat panggilan:", err.message);
    return [];
  }
};

// Semua surat panggilan sidang ini dalam satu berkas, untuk diunduh admin.
export const getSummonsPdf = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");
  if (!data.date || !data.time || data.status === "Draft") throw new Error("Jadwal sidang belum ditetapkan");
  const cases = await caseRepo.getById(data.case_id);
  assertWorkAreaAccess(user, cases, getUserWorkAreaIds(user));

  const ctx = await buildSummonsContext(cases, data);
  const letters = [reporterLetter(ctx), ...ctx.reportedList.map((item) => reportedLetter(ctx, item)), ...[...ctx.panelOfficers, ...(ctx.clerkOfficer ? [ctx.clerkOfficer] : [])].map((o) => officerLetter(ctx, o))];
  const buffer = await buildSummonsPdf(letters);
  return { buffer, caseNumber: cases.case_number, sessionNumber: data.session_number };
};

// Kabari petugas sidang yang punya email: semua kalau jadwal baru/berubah, kalau cuma susunan berubah hanya yang baru ditambahkan
export const notifyHearingOfficers = async (cases, hearing, previous = null) => {
  const current = hearing.officers || [];
  if (current.length === 0) return;
  const panel = current.filter((o) => o.duty !== "Clerk");
  const clerkOfficer = current.find((o) => o.duty === "Clerk") || null;
  const clerk = clerkOfficer ? clerkOfficer.name : null;

  const prevIds = new Set(((previous && previous.officers) || []).map((o) => o.id));
  const scheduleChanged = !previous || dayKey(previous.date) !== dayKey(hearing.date) || timeKey(previous.time) !== timeKey(hearing.time);

  const seen = new Set();
  const targets = current.filter((o) => {
    const email = o.email && String(o.email).trim().toLowerCase();
    if (!email || !o.is_active || seen.has(email)) return false;
    if (!scheduleChanged && prevIds.has(o.id)) return false;
    seen.add(email);
    return true;
  });
  if (targets.length === 0) return;

  const summonsCtx = await buildSummonsContext(cases, hearing).catch(() => null);
  const work_area = summonsCtx?.work_area || (await workAreaRepo.getById(cases.work_area_id).catch(() => null));
  const reportedList = summonsCtx?.reportedList || (await crRepo.getAllByCaseId(cases.id).catch(() => []));
  const companies = reportedList.map((r) => r.company).filter(Boolean);

  for (const officer of targets) {
    await sleep(1500);
    const isClerk = officer.duty === "Clerk";
    let attachments = [];
    if (summonsCtx) {
      try {
        const buffer = await buildSummonsPdf([officerLetter(summonsCtx, officer)]);
        attachments = [pdfAttachment(`Surat-Panggilan-Sidang-${hearing.session_number}-${safeName(cases.case_number)}.pdf`, buffer)];
      } catch (err) {
        console.error("Gagal membuat surat panggilan untuk petugas sidang:", err.message);
      }
    }
    try {
      await mailer.officerHearingAssignment(String(officer.email).trim(), {
        attachments,
        officerName: officer.name,
        duty: isClerk ? "Panitera" : `Anggota Majelis (${OFFICER_ROLE_LABEL[officer.role] || "Majelis"})`,
        caseNumber: cases.case_number,
        reporterName: cases.reporter_name,
        companies,
        workAreaName: work_area?.name || cases.work_area_name,
        date: hearing.date,
        time: hearing.time,
        sessionNumber: hearing.session_number,
        officeAddress: work_area?.address || null,
        mapLocation: work_area?.location || null,
        panel: panel.map((o) => o.name),
        clerk,
        changeNote: previous && scheduleChanged ? "Jadwal sidang yang Anda tangani telah diperbarui. Berikut rincian terbarunya:" : undefined,
      });
    } catch (err) {
      console.error(`Gagal mengirim email penugasan sidang ke ${officer.email}:`, err.message);
    }
  }
};

// Kabari pelapor dan terlapor soal jadwal. Ada jeda 1,5 detik per email biar Gmail nggak nge-throttle
const sendHearingScheduledEmails = async (cases, case_id, date, time, sessionNumber, officerCtx = null) => {
  // Alamat dan lokasi kantor diambil dari work_area kasus; kalau gagal nggak boleh nge-block email
  const work_area = await workAreaRepo.getById(cases.work_area_id).catch(() => null);
  const officeAddress = work_area?.address || null;
  const mapLocation = work_area?.location || null;

  // Surat panggilan (PDF) untuk pelapor dan terlapor; gagal membuat PDF tidak boleh menggagalkan email jadwalnya.
  let summonsCtx = null;
  let complaintCopy = [];
  if (officerCtx?.hearing) {
    try {
      summonsCtx = await buildSummonsContext(cases, officerCtx.hearing);
      complaintCopy = await copyOfComplaintAttachment(summonsCtx);
    } catch (err) {
      console.error("Gagal menyiapkan surat panggilan sidang:", err.message);
    }
  }
  const letterFile = (who) => `Surat-Panggilan-Sidang-${sessionNumber}-${who}-${safeName(cases.case_number)}.pdf`;
  const letterAttachment = async (letter, who) => {
    try {
      return [pdfAttachment(letterFile(who), await buildSummonsPdf([letter]))];
    } catch (err) {
      console.error("Gagal membuat surat panggilan:", err.message);
      return [];
    }
  };

  if (cases.reporter_email) {
    try {
      await mailer.reporterHearingScheduled(cases.reporter_email, {
        attachments: summonsCtx ? await letterAttachment(reporterLetter(summonsCtx), "Pelapor") : [],
        reporterName: cases.reporter_name,
        caseNumber: cases.case_number,
        date,
        time,
        sessionNumber,
        officeAddress,
        mapLocation,
      });
    } catch (err) {
      console.error("Gagal mengirim email jadwal sidang ke pelapor:", err.message);
    }
  }

  try {
    const reportedList = await crRepo.getAllByCaseId(case_id);
    const validReportedList = reportedList.filter(
      (item) => item.email && typeof item.email === "string" && item.email.trim() !== ""
    );

    for (const reported of validReportedList) {
      await sleep(1500);
      try {
        await mailer.reportedHearingScheduled(reported.email, {
          attachments: summonsCtx ? [...(await letterAttachment(reportedLetter(summonsCtx, reported), "Terlapor")), ...complaintCopy] : [],
          companyName: reported.company,
          ownerName: reported.owner,
          reporterName: cases.reporter_name,
          caseNumber: cases.case_number,
          date,
          time,
          sessionNumber,
          officeAddress,
          mapLocation,
        });
      } catch (mailErr) {
        console.error(`Gagal mengirim email jadwal sidang ke terlapor ${reported.email}:`, mailErr.message);
      }
    }
  } catch (err) {
    console.error("Gagal mengambil daftar terlapor untuk email jadwal sidang:", err.message);
  }

  // Terakhir, kabari petugas sidang yang ditugaskan (lihat notifyHearingOfficers).
  if (officerCtx) {
    try {
      await notifyHearingOfficers(cases, officerCtx.hearing, officerCtx.previous);
    } catch (err) {
      console.error("Gagal memproses email penugasan petugas sidang:", err.message);
    }
  }
};

// Dipakai result(): kabari pelapor dan terlapor soal hasil sidang
const sendHearingResultEmails = async (cases, case_id, status, settlement_method, court_result, reason) => {
  if (cases.reporter_email) {
    try {
      await mailer.reporterHearingResult(cases.reporter_email, {
        reporterName: cases.reporter_name,
        caseNumber: cases.case_number,
        status,
        settlementMethod: settlement_method,
        courtResult: court_result,
        reason,
      });
    } catch (err) {
      console.error("Gagal mengirim email hasil sidang ke pelapor:", err.message);
    }
  }

  try {
    const reportedList = await crRepo.getAllByCaseId(case_id);
    const validReportedList = reportedList.filter(
      (item) => item.email && typeof item.email === "string" && item.email.trim() !== ""
    );

    for (const reported of validReportedList) {
      await sleep(1500);
      try {
        await mailer.reportedHearingResult(reported.email, {
          companyName: reported.company,
          ownerName: reported.owner,
          reporterName: cases.reporter_name,
          caseNumber: cases.case_number,
          status,
          settlementMethod: settlement_method,
          courtResult: court_result,
          reason,
        });
      } catch (mailErr) {
        console.error(`Gagal mengirim email hasil sidang ke terlapor ${reported.email}:`, mailErr.message);
      }
    }
  } catch (err) {
    console.error("Gagal mengambil daftar terlapor untuk email hasil sidang:", err.message);
  }
};

export const getAll = async (page, perPage, search, case_id, user, filterWorkAreaId, status, dateFrom, dateTo) => {
  const offset = (page - 1) * perPage;
  const work_areas = getUserWorkAreaIds(user);
  const data = await repo.getAll(perPage, offset, search, case_id, user.id, work_areas, filterWorkAreaId, status, dateFrom, dateTo);
  const total = await repo.countAll(search, case_id, user.id, work_areas, filterWorkAreaId, status, dateFrom, dateTo);

  return { data, meta: { total, per_page: perPage, current_page: page, first_page: 1, last_page: Math.ceil(total / perPage) } };
};

export const getById = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  const cases = await caseRepo.getById(data.case_id);
  assertOwnerOrWorkAreaAccess(user, cases);

  return data;
};

// Kasus yang sudah disetujui (Approved) maupun yang sudah berjalan (In Progress) boleh dijadwalkan sidangnya.
const SCHEDULABLE_CASE_STATUSES = ["Approved", "In Progress"];

// Status kasus berubah menjadi Diproses secara otomatis saat sidang pertama dijadwalkan.
const startCaseIfApproved = async (cases, user) => {
  if (cases.status === "Approved") {
    await caseRepo.process(cases.id, "In Progress", new Date(), user.id);
  }
};

// Sidang baru langsung Terjadwal (tanggal dan jam wajib); kasus Disetujui otomatis jadi Diproses
export const create = async (case_id, { date, time, panel_officer_ids, clerk_officer_id } = {}, user) => {
  const cases = await caseRepo.getById(case_id);
  if (!cases) throw new Error("Case not found");

  assertWorkAreaAccess(user, cases);
  if (!SCHEDULABLE_CASE_STATUSES.includes(cases.status)) throw new Error("Invalid case status");

  if (!date || !time) throw new Error("Tanggal dan waktu sidang wajib diisi");
  assertNotPast(date);

  const { panel, clerk } = await resolveOfficers(cases, panel_officer_ids, clerk_officer_id);

  // Peringatan batas waktu: sidang ke-II setelah sidang I yang tidak dihadiri paling lambat 5 hari kerja (Pasal 36 ayat 2),
  // sidang pertama paling lambat hari kerja ke-7 (Pasal 26), dan penyelesaian paling lambat 21 hari kerja (Pasal 38).
  // Hanya peringatan; jadwal tetap disimpan.
  const warnings = [];
  const previousHearing = await repo.getLatestByCaseId(case_id);
  if (previousHearing?.status === "Absent" && previousHearing.date) {
    const deadline = addWorkingDays(previousHearing.date, SECOND_HEARING_WORKING_DAYS);
    if (dayKey(date) > deadline) {
      warnings.push(`Sidang ke-${previousHearing.session_number} tidak dihadiri; sidang berikutnya seharusnya paling lambat ${SECOND_HEARING_WORKING_DAYS} hari kerja setelahnya (${idDate(deadline)}) menurut Pasal 36 ayat 2 Kepmenperindag 350/MPP/Kep/12/2001.`);
    }
  }
  warnings.push(...scheduleDeadlineWarnings(cases, date, !previousHearing));
  const deadlineWarning = warnings.length > 0 ? warnings.join(" ") : null;

  const id = uuidv4();
  const created = await repo.create(id, case_id, "Scheduled", { date, time, panel, clerk });
  await startCaseIfApproved(cases, user);
  const createdData = await repo.getById(id);

  // Fire-and-forget -- lihat catatan di update().
  sendHearingScheduledEmails(cases, case_id, date, time, created.session_number, {
    hearing: createdData,
    previous: null,
  })
    .catch((err) => console.error("Gagal mengirim email jadwal sidang:", err.message));

  return { ...createdData, deadline_warning: deadlineWarning };
};

export const update = async (id, status, date, time, settlement_method, court_result, reason, panel_officer_ids, clerk_officer_id, reporter_present, reported_present, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  const cases = await caseRepo.getById(data.case_id);
  const userWorkAreas = getUserWorkAreaIds(user);
  assertWorkAreaAccess(user, cases, userWorkAreas);
  // Hasil sidang hanya bisa dicatat setelah kasus berjalan; mengatur jadwal (Draft/Scheduled) boleh sejak kasus disetujui.
  const allowedCaseStatuses = status === "Draft" || status === "Scheduled" ? SCHEDULABLE_CASE_STATUSES : ["In Progress"];
  if (!allowedCaseStatuses.includes(cases.status)) throw new Error("Invalid case status");

  // Form Edit dulu bisa menimpa hasil sidang yang sudah final, jadi aturannya disamain dengan schedule()/result()
  if (status === "Completed") {
    if (!settlement_method || !court_result) {
      throw new Error("Metode penyelesaian dan hasil sidang wajib diisi untuk status Completed");
    }
    await assertSingleMethod(data, settlement_method);
  } else if (status === "Rescheduled" || status === "Cancelled") {
    if (!reason || !reason.trim()) {
      throw new Error(`Alasan wajib diisi untuk status ${STATUS_ID[status] || status}`);
    }
  } else if (status === "Absent") {
    // Alasan boleh kosong; diisi otomatis dari data kehadiran (lihat di bawah).
  } else if (status === "Scheduled") {
    if (!date || !time) {
      throw new Error("Tanggal dan waktu wajib diisi untuk status Scheduled");
    }
  }

  // Majelis, panitera, dan kehadiran ikut aturan schedule dan result; di form Edit petugas yang nggak dikirim dikosongkan
  const { panel, clerk } = await resolveOfficers(cases, panel_officer_ids === undefined ? [] : panel_officer_ids, clerk_officer_id === undefined ? null : clerk_officer_id, (data.officers || []).map((o) => o.id));
  const reporterFlag = toFlag(reporter_present);
  const reportedFlag = toFlag(reported_present);
  if (status === "Completed" && (reporterFlag === null || reportedFlag === null)) {
    throw new Error("Kehadiran pelapor dan terlapor wajib dicatat");
  }
  if (status === "Absent") {
    await assertAbsentRules(data, reporterFlag, reportedFlag);
    if (!reason || !reason.trim()) reason = absentReason(reporterFlag, reportedFlag);
  }

  await repo.update(id, status, date, time, settlement_method, court_result, reason, panel, clerk, reporterFlag, reportedFlag);
  if (status === "Scheduled") await startCaseIfApproved(cases, user);
  const updatedData = await repo.getById(id);

  // Form Edit juga bisa set status Scheduled, jadi pelapor dan terlapor tetap dikabari; tanpa await
  if (status === "Scheduled") {
    sendHearingScheduledEmails(cases, data.case_id, date, time, data.session_number, {
      hearing: updatedData,
      previous: data.status === "Scheduled" ? data : null,
    })
      .catch((err) => console.error("Gagal mengirim email jadwal sidang:", err.message));
  }

  return updatedData;
};

export const schedule = async (id, date, time, panel_officer_ids, clerk_officer_id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");

  const allowedStatus = ["Draft", "Rescheduled"];
  if (!allowedStatus.includes(data.status)) throw new Error("Invalid court status");
  assertNotPast(date);

  const cases = await caseRepo.getById(data.case_id);
  const userWorkAreas = getUserWorkAreaIds(user);
  assertWorkAreaAccess(user, cases, userWorkAreas);
  if (!SCHEDULABLE_CASE_STATUSES.includes(cases.status)) throw new Error("Invalid case status");

  // Petugas yang tidak dikirim (atau dikosongkan) dibiarkan seperti semula.
  const resolved = await resolveOfficers(cases, panel_officer_ids, clerk_officer_id, (data.officers || []).map((o) => o.id));
  const panel = resolved.panel && resolved.panel.length > 0 ? resolved.panel : undefined;
  const clerk = resolved.clerk || undefined;

  const status = "Scheduled";
  await repo.schedule(id, status, date, time, panel, clerk);
  await startCaseIfApproved(cases, user);
  const updatedData = await repo.getById(id);

  // Fire-and-forget -- lihat catatan di update() di atas.
  sendHearingScheduledEmails(cases, data.case_id, date, time, data.session_number, {
    hearing: updatedData,
    previous: null,
  })
    .catch((err) => console.error("Gagal mengirim email jadwal sidang:", err.message));

  // Jadwal ulang tetap dicek terhadap batas 7 hari kerja (sidang pertama) dan 21 hari kerja.
  const warnings = scheduleDeadlineWarnings(cases, date, data.session_number === 1);
  return { ...updatedData, deadline_warning: warnings.length > 0 ? warnings.join(" ") : null };
};

export const result = async (id, status, settlement_method, court_result, reason, reporter_present, reported_present, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");
  if (data.status !== "Scheduled") throw new Error("Invalid court status");

  const cases = await caseRepo.getById(data.case_id);
  const userWorkAreas = getUserWorkAreaIds(user);
  assertWorkAreaAccess(user, cases, userWorkAreas);
  if (cases.status !== "In Progress") throw new Error("Invalid case status");

  // Sama seperti update(): Completed butuh metode dan hasil, Rescheduled/Cancelled butuh alasan
  if (!["Completed", "Rescheduled", "Cancelled", "Absent"].includes(status)) throw new Error("Invalid input status");
  if (status === "Completed" && (!settlement_method || !court_result)) {
    throw new Error("Metode penyelesaian dan hasil sidang wajib diisi untuk status Completed");
  }
  if (status === "Completed") await assertSingleMethod(data, settlement_method);
  if (status === "Completed" && !data.minutes_file) {
    throw new Error("Berita acara sidang wajib diunggah untuk status Selesai");
  }
  if ((status === "Rescheduled" || status === "Cancelled") && (!reason || !reason.trim())) {
    throw new Error(`Alasan wajib diisi untuk status ${STATUS_ID[status] || status}`);
  }

  // Kehadiran menentukan jalannya perkara (sidang kedua: konsumen absen = gugur, pelaku usaha absen = dikabulkan), jadi wajib dicatat pada sidang yang selesai atau tidak dihadiri
  const reporterFlag = toFlag(reporter_present);
  const reportedFlag = toFlag(reported_present);
  if (status === "Completed" && (reporterFlag === null || reportedFlag === null)) {
    throw new Error("Kehadiran pelapor dan terlapor wajib dicatat");
  }
  if (status === "Absent") {
    await assertAbsentRules(data, reporterFlag, reportedFlag);
    if (!reason || !reason.trim()) reason = absentReason(reporterFlag, reportedFlag);
  }

  await repo.result(id, status, settlement_method, court_result, reason, reporterFlag, reportedFlag);
  const updatedData = await repo.getById(id);

  // Fire-and-forget -- lihat catatan di update() di atas.
  sendHearingResultEmails(cases, data.case_id, status, settlement_method, court_result, reason)
    .catch((err) => console.error("Gagal mengirim email hasil sidang:", err.message));

  return updatedData;
};

// Berita acara boleh diunggah atau diganti setelah sidang terjadwal; sidang Draf belum punya
export const uploadMinutes = async (id, filePath, user) => {
  const data = await repo.getById(id);
  if (!data) {
    deleteFile(filePath);
    throw new Error("Data not found");
  }
  try {
    if (!filePath) throw new Error("Berkas berita acara wajib dipilih");
    if (data.status === "Draft") throw new Error("Invalid court status");
    const cases = await caseRepo.getById(data.case_id);
    assertWorkAreaAccess(user, cases, getUserWorkAreaIds(user));
  } catch (err) {
    deleteFile(filePath);
    throw err;
  }
  const next = replaceFile(data.minutes_file, filePath);
  await repo.setMinutesFile(id, next);
  return repo.getById(id);
};

export const viewMinutes = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");
  const cases = await caseRepo.getById(data.case_id);
  assertOwnerOrWorkAreaAccess(user, cases);
  if (!data.minutes_file) throw new Error("File tidak ada");
  return data.minutes_file;
};

export const remove = async (id, user) => {
  const data = await repo.getById(id);
  if (!data) throw new Error("Data not found");
  const allowedStatus = ["Draft", "Cancelled"];
  if (!allowedStatus.includes(data.status)) throw new Error("Invalid court status");

  const cases = await caseRepo.getById(data.case_id);
  assertWorkAreaAccess(user, cases);
  if (!SCHEDULABLE_CASE_STATUSES.includes(cases.status)) throw new Error("Invalid case status");

  await repo.remove(id);
  deleteFile(data.minutes_file);
  return true;
};
