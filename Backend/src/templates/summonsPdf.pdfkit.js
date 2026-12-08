import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";

// Surat Panggilan Sidang (PDF), dibuat langsung dengan pdfkit seperti Berkas Pengaduan (regPdf.pdfkit.js) dan memakai kop
// surat yang sama. Satu surat untuk satu penerima (pelapor, terlapor, anggota majelis, atau panitera); beberapa surat dapat
// digabung dalam satu berkas (satu surat per halaman) untuk unduhan admin.
// Dasar isi: Kepmenperindag 350/MPP/Kep/12/2001 Pasal 26 (surat panggilan memuat hari, tanggal, jam, tempat sidang, dan
// kewajiban pelaku usaha menyerahkan surat jawaban pada sidang pertama) dan Pasal 36 (kesempatan terakhir pada sidang kedua).

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const readAsset = (filename) => {
  try {
    return fs.readFileSync(path.join(__dirname, "../assets", filename));
  } catch {
    return null;
  }
};
const LOGO_BPSK = readAsset("logo-bpsk.png");
const LOGO_BANTEN = readAsset("logo-banten.png");

const MARGIN = 40;
const PAGE_W = 595.28;
const CONTENT_W = PAGE_W - MARGIN * 2;
const INK = "#0f172a";
const MUTED = "#64748b";

const text = (v) => (v === null || v === undefined || String(v).trim() === "" ? "-" : String(v));
const dayOf = (key) => new Date(`${String(key).slice(0, 10)}T00:00:00`);
const formatLong = (key) => dayOf(key).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
const weekday = (key) => dayOf(key).toLocaleDateString("id-ID", { weekday: "long" });
const formatTime = (value) => (value ? `${String(value).slice(0, 5)} WIB` : "-");

// "WKP 2" -> "WILAYAH KERJA PROVINSI 2"
const workAreaLineOf = (workAreaName) => {
  if (!workAreaName) return "";
  const m = String(workAreaName).match(/\d+/);
  return m ? `WILAYAH KERJA PROVINSI ${m[0]}` : String(workAreaName).toUpperCase();
};

const drawLetterhead = (doc, { workAreaName, workAreaAddress, workAreaPhone, workAreaEmail }) => {
  const top = MARGIN;
  if (LOGO_BANTEN) doc.image(LOGO_BANTEN, MARGIN, top, { fit: [58, 58] });
  if (LOGO_BPSK) doc.image(LOGO_BPSK, PAGE_W - MARGIN - 58, top, { fit: [58, 58] });
  const headX = MARGIN + 70;
  const headW = CONTENT_W - 140;
  doc.fillColor(INK).font("Helvetica-Bold").fontSize(12).text("BADAN PENYELESAIAN SENGKETA KONSUMEN (BPSK)", headX, top + 2, { width: headW, align: "center" });
  const line = workAreaLineOf(workAreaName);
  doc.font("Helvetica-Bold").fontSize(11).text(`PROVINSI BANTEN${line ? ` - ${line}` : ""}`, headX, doc.y + 2, { width: headW, align: "center" });
  doc.font("Helvetica").fontSize(8.5).fillColor("#334155");
  if (workAreaAddress) doc.text(String(workAreaAddress), headX, doc.y + 2, { width: headW, align: "center" });
  const contact = [workAreaPhone, workAreaEmail].filter(Boolean).join(" | ");
  if (contact) doc.text(contact, headX, doc.y + 1, { width: headW, align: "center" });
  const lineY = Math.max(doc.y, top + 62) + 8;
  doc.moveTo(MARGIN, lineY).lineWidth(2).strokeColor(INK).lineTo(PAGE_W - MARGIN, lineY).stroke();
  doc.moveTo(MARGIN, lineY + 3).lineWidth(0.6).lineTo(PAGE_W - MARGIN, lineY + 3).stroke();
  return lineY + 3;
};

const drawLetter = (doc, l) => {
  const lineY = drawLetterhead(doc, l);
  const CX = MARGIN;
  const CW = CONTENT_W;

  // ---------- Judul ----------
  doc.y = lineY + 16;
  doc.fillColor(INK).font("Helvetica-Bold").fontSize(14).text("SURAT PANGGILAN SIDANG", CX, doc.y, { width: CW, align: "center", underline: true });
  doc.font("Helvetica").fontSize(10.5).text(`Nomor Register Perkara: ${text(l.caseNumber)}`, CX, doc.y + 4, { width: CW, align: "center" });
  doc.y += 14;

  // Tanggal surat (kanan) dan keterangan surat (kiri)
  doc.font("Helvetica").fontSize(10).fillColor(INK).text(formatLong(l.issuedAt || new Date().toISOString()), CX, doc.y, { width: CW, align: "right" });
  doc.y += 2;
  const meta = (label, value) => {
    const y = doc.y;
    doc.font("Helvetica").fontSize(10).text(label, CX, y, { width: 60 });
    doc.text(`: ${value}`, CX + 60, y, { width: CW - 60 });
    doc.y = Math.max(doc.y, y + 14);
  };
  meta("Perihal", `Panggilan Sidang ke-${l.sessionNumber} Penyelesaian Sengketa Konsumen`);
  if (l.hasCopy) meta("Lampiran", "1 (satu) berkas salinan pengaduan");
  doc.y += 8;

  // ---------- Penerima ----------
  doc.font("Helvetica-Bold").fontSize(10).text("Kepada Yth.", CX, doc.y, { width: CW });
  const a = l.addressee || {};
  doc.font("Helvetica-Bold").text(text(a.name), CX, doc.y, { width: CW });
  doc.font("Helvetica");
  if (a.role) doc.text(a.role, CX, doc.y, { width: CW });
  if (a.company) doc.text(a.company, CX, doc.y, { width: CW });
  if (a.address) doc.text(String(a.address), CX, doc.y, { width: CW });
  doc.text("di tempat", CX, doc.y + 2, { width: CW });
  doc.y += 12;

  // ---------- Isi ----------
  const para = (value, opts = {}) => {
    doc.font("Helvetica").fontSize(10.5).fillColor(INK).text(value, CX, doc.y, { width: CW, align: "justify", lineGap: 2, ...opts });
    doc.y += 8;
  };
  para("Dengan hormat,");
  if (l.recipient === "reporter") {
    para(`Sehubungan dengan pengaduan konsumen yang Saudara ajukan kepada Badan Penyelesaian Sengketa Konsumen (BPSK) Provinsi Banten dengan nomor register ${text(l.caseNumber)}, dengan ini Saudara dipanggil untuk menghadiri sidang ke-${l.sessionNumber} penyelesaian sengketa konsumen yang akan dilaksanakan pada:`);
  } else if (l.recipient === "reported") {
    para(`Sehubungan dengan pengaduan konsumen atas nama ${text(l.reporterName)} terhadap ${text(l.company)} dengan nomor register ${text(l.caseNumber)}, dengan ini Saudara dipanggil untuk menghadiri sidang ke-${l.sessionNumber} penyelesaian sengketa konsumen pada Badan Penyelesaian Sengketa Konsumen (BPSK) Provinsi Banten yang akan dilaksanakan pada:`);
  } else {
    para(`Sehubungan dengan penanganan pengaduan konsumen dengan nomor register ${text(l.caseNumber)}, dengan ini Saudara dipanggil untuk menghadiri sidang ke-${l.sessionNumber} penyelesaian sengketa konsumen dalam kedudukan sebagai ${text(l.duty)}, yang akan dilaksanakan pada:`);
  }

  // Rincian sidang
  const row = (label, value) => {
    const labelW = 130;
    const valueW = CW - labelW - 28;
    doc.font("Helvetica").fontSize(10);
    const h = Math.max(doc.heightOfString(text(value), { width: valueW }), 12);
    const y = doc.y;
    doc.text(label, CX + 14, y, { width: labelW });
    doc.text(":", CX + 14 + labelW, y, { width: 10 });
    doc.text(text(value), CX + 14 + labelW + 12, y, { width: valueW });
    doc.y = y + h + 3;
  };
  row("Hari", weekday(l.date));
  row("Tanggal", formatLong(l.date));
  row("Pukul", formatTime(l.time));
  row("Tempat", l.officeAddress || (l.workAreaName ? `Kantor BPSK ${l.workAreaName}` : "-"));
  row("Pelapor (Konsumen)", l.reporterName);
  if (l.companies?.length) row("Terlapor (Pelaku Usaha)", l.companies.join(", "));
  (l.panel || []).forEach((name, i) => row(i === 0 ? "Ketua Majelis" : `Anggota Majelis ${i}`, name));
  if (l.clerk) row("Panitera", l.clerk);
  doc.y += 14;

  if (l.recipient === "reported" && l.sessionNumber === 1) {
    para("Sesuai Pasal 26 ayat (2) Kepmenperindag 350/MPP/Kep/12/2001, pada hari persidangan pertama Saudara berkewajiban menyerahkan surat jawaban atas pengaduan konsumen tersebut. Salinan berkas pengaduan terlampir pada surat ini.");
  } else if (l.recipient === "officer") {
    para("Mohon Saudara hadir tepat waktu. Apabila berhalangan, segera hubungi Sekretariat BPSK agar penugasan dapat diatur ulang.");
  } else {
    para("Mohon Saudara hadir tepat waktu dengan membawa tanda pengenal serta alat bukti yang diperlukan.");
  }
  if (l.lastChance) {
    para("Sidang ini merupakan kesempatan terakhir setelah sidang sebelumnya tidak dihadiri oleh salah satu atau kedua pihak (Pasal 36 ayat 1). Apabila pada sidang ini konsumen tidak hadir, gugatan dinyatakan gugur demi hukum; apabila pelaku usaha tidak hadir, gugatan konsumen dikabulkan tanpa kehadiran pelaku usaha (Pasal 36 ayat 3).");
  }
  para("Demikian surat panggilan ini disampaikan untuk dapat dihadiri. Atas perhatian dan kehadiran Saudara, diucapkan terima kasih.");

  // ---------- Tanda tangan ----------
  const sigW = 210;
  const sigX = PAGE_W - MARGIN - sigW;
  if (doc.y + 110 > 841.89 - MARGIN) doc.addPage();
  doc.y += 6;
  const sy = doc.y;
  doc.font("Helvetica").fontSize(10.5).fillColor(INK).text(`Ketua BPSK Provinsi Banten${workAreaLineOf(l.workAreaName) ? `\n${workAreaLineOf(l.workAreaName)}` : ""}`, sigX, sy, { width: sigW, align: "center" });
  doc.y = Math.max(doc.y, sy + 30) + 46;
  doc.text("(........................................)", sigX, doc.y, { width: sigW, align: "center" });
  doc.y += 18;

  // ---------- Catatan ----------
  doc.moveTo(MARGIN, doc.y).lineTo(PAGE_W - MARGIN, doc.y).lineWidth(0.6).strokeColor("#94a3b8").stroke();
  doc.fillColor(MUTED).font("Helvetica-Oblique").fontSize(8.5).text("Surat ini dibuat otomatis oleh Sistem Informasi BPSK Provinsi Banten berdasarkan jadwal sidang yang ditetapkan petugas. Dicetak untuk ditandatangani Ketua BPSK apabila diperlukan sebagai surat panggilan resmi.", MARGIN, doc.y + 6, { width: CONTENT_W, align: "justify" });
};

// `letters`: daftar surat; satu surat per halaman.
export const buildSummonsPdf = (letters) =>
  new Promise((resolve, reject) => {
    const first = letters[0] || {};
    const doc = new PDFDocument({
      size: "A4",
      margin: MARGIN,
      info: { Title: `Surat Panggilan Sidang ${first.caseNumber || ""}`.trim(), Author: "BPSK Provinsi Banten" },
    });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
    letters.forEach((letter, i) => {
      if (i > 0) doc.addPage();
      drawLetter(doc, letter);
    });
    doc.end();
  });
