import { sendMail } from "../../../utils/mailer.util.js";
import { BRAND_NAME, addressee, button, callout, esc, greeting, infoTable, p, renderEmail, strong } from "../../../utils/emailTemplate.util.js";

const formatTanggal = (dateStr) => {
  if (!dateStr) return "-";
  try {
    return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(new Date(dateStr));
  } catch {
    return dateStr;
  }
};

const formatJam = (timeStr) => {
  if (!timeStr) return "-";
  return timeStr.slice(0, 5); // "10:00:00" -> "10:00"
};

// work_areas.location bisa link Google Maps atau teks bebas; teks dibungkus jadi link pencarian
const toMapLinkUrl = (value) => {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://www.google.com/maps?q=${encodeURIComponent(trimmed)}`;
};

const scheduleInfoTable = (caseNumber, date, time, officeAddress, sessionNumber) =>
  infoTable([
    ["Nomor Register Perkara", caseNumber, { mono: true }],
    sessionNumber ? ["Urutan Sidang", `Ke-${sessionNumber}`] : null,
    ["Tanggal Sidang", formatTanggal(date)],
    ["Waktu Sidang", `${formatJam(time)} WIB`],
    officeAddress ? ["Lokasi Sidang", officeAddress] : null,
  ]);

// Tombol link Google Maps, dipakai bareng email pelapor dan terlapor
const mapLinkButton = (mapUrl) => (mapUrl ? button(mapUrl, "Lihat Lokasi di Peta") : "");

// Email ke Pelapor -- ngabarin jadwal sidang perkara yang mereka ajukan sudah ditetapkan
export const reporterHearingScheduled = async (email, { reporterName, caseNumber, date, time, sessionNumber, officeAddress, mapLocation, attachments = [] }) => {
  const mapUrl = toMapLinkUrl(mapLocation);

  const bodyHtml = `
    ${greeting(reporterName)}
    ${p("Jadwal sidang untuk perkara pengaduan konsumen yang Anda ajukan telah ditetapkan, dengan rincian berikut:")}
    ${scheduleInfoTable(caseNumber, date, time, officeAddress, sessionNumber)}
    ${mapLinkButton(mapUrl)}
    ${p("Surat panggilan sidang terlampir pada email ini (PDF). Mohon hadir tepat waktu sesuai jadwal di atas. Jika ada kendala, segera hubungi petugas BPSK Provinsi Banten.", { last: true })}
  `;

  const htmlContent = renderEmail({ title: "Jadwal Sidang Ditetapkan", eyebrow: "Jadwal Sidang", heading: "Jadwal Sidang Ditetapkan", bodyHtml });

  const textContent = `
Jadwal Sidang Perkara Ditetapkan - ${BRAND_NAME}
Halo ${reporterName || "Pelapor"},
Jadwal sidang untuk perkara Anda telah ditetapkan:
- Nomor Register Perkara: ${caseNumber || "-"}
${sessionNumber ? `- Urutan Sidang: Ke-${sessionNumber}\n` : ""}- Tanggal Sidang: ${formatTanggal(date)}
- Waktu Sidang: ${formatJam(time)} WIB
${officeAddress ? `- Lokasi Sidang: ${officeAddress}\n` : ""}${mapUrl ? `- Lihat Lokasi di Peta: ${mapUrl}\n` : ""}Mohon hadir tepat waktu sesuai jadwal di atas.
Email ini dikirim secara otomatis oleh sistem ${BRAND_NAME}.
  `.trim();

  return sendMail({
    to: email,
    subject: `Jadwal Sidang Ditetapkan - Reg: ${caseNumber || "-"}`,
    html: htmlContent,
    text: textContent,
    attachments,
  });
};

// Label dan warna per status hasil sidang, dipakai bareng email pelapor dan terlapor
const RESULT_LABEL = {
  Completed: { text: "SIDANG SELESAI", tone: "success" },
  Rescheduled: { text: "SIDANG DITUNDA / DIJADWAL ULANG", tone: "warning" },
  Absent: { text: "SIDANG TIDAK DIHADIRI / BERLANJUT KE SIDANG BERIKUTNYA", tone: "warning" },
  Cancelled: { text: "SIDANG DIBATALKAN", tone: "danger" },
};

const resultInfoTable = (caseNumber, status, settlementMethod, courtResult, reason) =>
  infoTable([
    ["Nomor Register Perkara", caseNumber, { mono: true }],
    status === "Completed" ? ["Metode Penyelesaian", settlementMethod] : null,
    status === "Completed" ? ["Hasil Sidang / Putusan", courtResult] : null,
    status !== "Completed" ? ["Alasan", reason] : null,
  ]);

// Email ke Pelapor -- ngabarin hasil sidang (Completed/Rescheduled/Cancelled)
export const reporterHearingResult = async (email, { reporterName, caseNumber, status, settlementMethod, courtResult, reason }) => {
  const label = RESULT_LABEL[status] || RESULT_LABEL.Completed;

  const bodyHtml = `
    ${greeting(reporterName)}
    ${p("Berikut hasil sidang untuk perkara pengaduan konsumen yang Anda ajukan:")}
    ${callout({ tone: label.tone, label: "Hasil Sidang", value: label.text })}
    ${resultInfoTable(caseNumber, status, settlementMethod, courtResult, reason)}
    ${p(`${status === "Completed" ? "Perkara ini telah mencapai putusan akhir." : "Silakan pantau jadwal sidang selanjutnya melalui aplikasi."} Jika ada pertanyaan, segera hubungi petugas BPSK Provinsi Banten.`, { last: true })}
  `;

  const htmlContent = renderEmail({ title: "Hasil Sidang Perkara", eyebrow: "Hasil Sidang", heading: "Hasil Sidang Perkara", bodyHtml });

  const textContent = `
Hasil Sidang Perkara - ${BRAND_NAME}
Halo ${reporterName || "Pelapor"},
Hasil sidang untuk perkara Anda: ${label.text}
- Nomor Register Perkara: ${caseNumber || "-"}
${status === "Completed" ? `- Metode Penyelesaian: ${settlementMethod || "-"}\n- Hasil Sidang / Putusan: ${courtResult || "-"}` : `- Alasan: ${reason || "-"}`}
Email ini dikirim secara otomatis oleh sistem ${BRAND_NAME}.
  `.trim();

  return sendMail({
    to: email,
    subject: `Hasil Sidang - ${label.text} - Reg: ${caseNumber || "-"}`,
    html: htmlContent,
    text: textContent,
  });
};

// Email ke Terlapor -- ngabarin hasil sidang perkara yang melibatkan mereka
export const reportedHearingResult = async (email, { companyName, ownerName, reporterName, caseNumber, status, settlementMethod, courtResult, reason }) => {
  const label = RESULT_LABEL[status] || RESULT_LABEL.Completed;

  const bodyHtml = `
    ${addressee({ ownerName, companyName })}
    ${p(`Berikut hasil sidang untuk perkara pengaduan konsumen atas nama ${strong(reporterName || "Konsumen")} yang melibatkan ${strong(companyName || "instansi/perusahaan Anda")}:`)}
    ${callout({ tone: label.tone, label: "Hasil Sidang", value: label.text })}
    ${resultInfoTable(caseNumber, status, settlementMethod, courtResult, reason)}
    ${p(`${status === "Completed" ? "Perkara ini telah mencapai putusan akhir." : "Silakan pantau jadwal sidang selanjutnya melalui pemberitahuan resmi berikutnya."} Jika ada pertanyaan, segera hubungi petugas BPSK Provinsi Banten.`, { last: true })}
  `;

  const htmlContent = renderEmail({ title: "Hasil Sidang Perkara", eyebrow: "Pemberitahuan Resmi", heading: "Hasil Sidang Perkara", bodyHtml });

  const textContent = `
Hasil Sidang Perkara - ${BRAND_NAME}
Kepada Yth. ${ownerName ? `Bapak/Ibu ${ownerName}` : "Pimpinan / Pengurus"} (${companyName || "Pihak Terlapor"}),
Hasil sidang untuk perkara atas nama ${reporterName || "Konsumen"}: ${label.text}
- Nomor Register Perkara: ${caseNumber || "-"}
${status === "Completed" ? `- Metode Penyelesaian: ${settlementMethod || "-"}\n- Hasil Sidang / Putusan: ${courtResult || "-"}` : `- Alasan: ${reason || "-"}`}
Email ini dikirim secara otomatis oleh sistem ${BRAND_NAME}.
  `.trim();

  return sendMail({
    to: email,
    subject: `Hasil Sidang - ${label.text} - Reg: ${caseNumber || "-"}`,
    html: htmlContent,
    text: textContent,
  });
};

// Email ke Terlapor -- ngabarin jadwal sidang perkara yang melibatkan mereka
export const reportedHearingScheduled = async (email, { companyName, ownerName, reporterName, caseNumber, date, time, sessionNumber, officeAddress, mapLocation, attachments = [] }) => {
  const mapUrl = toMapLinkUrl(mapLocation);

  const bodyHtml = `
    ${addressee({ ownerName, companyName })}
    ${p(`Jadwal sidang untuk perkara pengaduan konsumen atas nama ${strong(reporterName || "Konsumen")} yang melibatkan ${strong(companyName || "instansi/perusahaan Anda")} telah ditetapkan, dengan rincian berikut:`)}
    ${scheduleInfoTable(caseNumber, date, time, officeAddress, sessionNumber)}
    ${mapLinkButton(mapUrl)}
    ${p(`Surat panggilan sidang terlampir pada email ini (PDF). Mohon hadir tepat waktu sesuai jadwal di atas beserta dokumen pendukung yang relevan. Jika ada kendala, segera hubungi petugas ${esc("BPSK Provinsi Banten")}.`, { last: true })}
  `;

  const htmlContent = renderEmail({ title: "Jadwal Sidang Ditetapkan", eyebrow: "Pemberitahuan Resmi", heading: "Jadwal Sidang Ditetapkan", bodyHtml });

  const textContent = `
Jadwal Sidang Perkara Ditetapkan - ${BRAND_NAME}
Kepada Yth. ${ownerName ? `Bapak/Ibu ${ownerName}` : "Pimpinan / Pengurus"} (${companyName || "Pihak Terlapor"}),
Jadwal sidang untuk perkara atas nama ${reporterName || "Konsumen"} telah ditetapkan:
- Nomor Register Perkara: ${caseNumber || "-"}
${sessionNumber ? `- Urutan Sidang: Ke-${sessionNumber}\n` : ""}- Tanggal Sidang: ${formatTanggal(date)}
- Waktu Sidang: ${formatJam(time)} WIB
${officeAddress ? `- Lokasi Sidang: ${officeAddress}\n` : ""}${mapUrl ? `- Lihat Lokasi di Peta: ${mapUrl}\n` : ""}Mohon hadir tepat waktu sesuai jadwal di atas beserta dokumen pendukung yang relevan.
Email ini dikirim secara otomatis oleh sistem ${BRAND_NAME}.
  `.trim();

  return sendMail({
    to: email,
    subject: `Jadwal Sidang Ditetapkan - Reg: ${caseNumber || "-"}`,
    html: htmlContent,
    text: textContent,
    attachments,
  });
};

// Email ke petugas sidang (anggota majelis atau panitera) -- ngabarin mereka ditugaskan pada sebuah sidang.
export const officerHearingAssignment = async (
  email,
  { officerName, duty, caseNumber, reporterName, companies = [], workAreaName, date, time, sessionNumber, officeAddress, mapLocation, panel = [], clerk, changeNote, attachments = [] }
) => {
  const mapUrl = toMapLinkUrl(mapLocation);

  const bodyHtml = `
    ${greeting(officerName, "Bapak/Ibu")}
    ${p(changeNote ? esc(changeNote) : `Anda ditugaskan sebagai ${strong(duty)} pada sidang penyelesaian sengketa konsumen berikut:`)}
    ${infoTable([
      ["Tugas Anda", duty],
      ["Nomor Register Perkara", caseNumber, { mono: true }],
      sessionNumber ? ["Urutan Sidang", `Ke-${sessionNumber}`] : null,
      ["Tanggal Sidang", formatTanggal(date)],
      ["Waktu Sidang", `${formatJam(time)} WIB`],
      officeAddress ? ["Lokasi Sidang", officeAddress] : null,
      workAreaName ? ["Wilayah Kerja", workAreaName] : null,
      ["Pelapor (Konsumen)", reporterName],
      companies.length ? ["Terlapor (Pelaku Usaha)", companies.join(", ")] : null,
    ])}
    ${
      panel.length || clerk
        ? `${p(`${strong("Susunan sidang")}`)}
           ${infoTable([
             ...panel.map((name, i) => [i === 0 ? "Majelis" : "", name]),
             clerk ? ["Panitera", clerk] : null,
           ])}`
        : ""
    }
    ${mapLinkButton(mapUrl)}
    ${p("Surat panggilan sidang terlampir pada email ini (PDF). Mohon hadir tepat waktu sesuai jadwal di atas. Jika berhalangan, segera hubungi petugas BPSK Provinsi Banten agar penugasan dapat diatur ulang.", { last: true })}
  `;

  const htmlContent = renderEmail({ title: "Penugasan Sidang", eyebrow: "Penugasan Sidang", heading: "Anda Ditugaskan pada Sidang", bodyHtml });

  const textContent = `
Penugasan Sidang - ${BRAND_NAME}
Halo ${officerName || "Bapak/Ibu"},
${changeNote || `Anda ditugaskan sebagai ${duty} pada sidang berikut:`}
- Nomor Register Perkara: ${caseNumber || "-"}
${sessionNumber ? `- Urutan Sidang: Ke-${sessionNumber}
` : ""}- Tanggal Sidang: ${formatTanggal(date)}
- Waktu Sidang: ${formatJam(time)} WIB
${officeAddress ? `- Lokasi Sidang: ${officeAddress}
` : ""}${mapUrl ? `- Lihat Lokasi di Peta: ${mapUrl}
` : ""}- Pelapor: ${reporterName || "-"}
${companies.length ? `- Terlapor: ${companies.join(", ")}
` : ""}Mohon hadir tepat waktu sesuai jadwal di atas.
Email ini dikirim secara otomatis oleh sistem ${BRAND_NAME}.
  `.trim();

  return sendMail({
    to: email,
    subject: `Penugasan Sidang - Reg: ${caseNumber || "-"} - ${formatTanggal(date)}`,
    html: htmlContent,
    text: textContent,
    attachments,
  });
};
