import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";

// Berkas Pengaduan (unduhan dan lampiran email) dibuat langsung dengan pustaka PDF tanpa browser; susunannya mengikuti formulir kertas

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
const PAGE_H = 841.89;
const CONTENT_W = PAGE_W - MARGIN * 2;
const INK = "#0f172a";
const MUTED = "#64748b";
const LABEL_W = 150;

const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" });
};
const formatTime = (value) => (value ? String(value).slice(0, 5) : "-");
const text = (v) => (v === null || v === undefined || String(v).trim() === "" ? "-" : String(v));

// "WKP 2" -> "WILAYAH KERJA PROVINSI 2"
const workAreaLineOf = (workAreaName) => {
  if (!workAreaName) return "";
  const m = String(workAreaName).match(/\d+/);
  return m ? `WILAYAH KERJA PROVINSI ${m[0]}` : String(workAreaName).toUpperCase();
};

export const buildVerificationPdf = (data) =>
  new Promise((resolve, reject) => {
    const {
      caseNumber,
      verifiedAt,
      workAreaName,
      workAreaAddress,
      workAreaPhone,
      workAreaEmail,
      reporter = {},
      reportedList = [],
      complaint = {},
      chronology,
      demandType,
    } = data;

    const doc = new PDFDocument({ size: "A4", margin: MARGIN, bufferPages: true, info: { Title: `Berkas Pengaduan ${caseNumber || ""}`.trim(), Author: "BPSK Provinsi Banten" } });
    const chunks = [];
    doc.on("data", (c) => chunks.push(c));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    const bottomLimit = () => PAGE_H - MARGIN;
    const ensure = (h) => {
      if (doc.y + h > bottomLimit()) doc.addPage();
    };

    // Kop surat
    const top = MARGIN;
    if (LOGO_BANTEN) doc.image(LOGO_BANTEN, MARGIN, top, { fit: [58, 58] });
    if (LOGO_BPSK) doc.image(LOGO_BPSK, PAGE_W - MARGIN - 58, top, { fit: [58, 58] });
    const headX = MARGIN + 70;
    const headW = CONTENT_W - 140;
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(12).text("BADAN PENYELESAIAN SENGKETA KONSUMEN (BPSK)", headX, top + 2, { width: headW, align: "center" });
    const workAreaLine = workAreaLineOf(workAreaName);
    doc.font("Helvetica-Bold").fontSize(11).text(`PROVINSI BANTEN${workAreaLine ? ` - ${workAreaLine}` : ""}`, headX, doc.y + 2, { width: headW, align: "center" });
    doc.font("Helvetica").fontSize(8.5).fillColor("#334155");
    if (workAreaAddress) doc.text(String(workAreaAddress), headX, doc.y + 2, { width: headW, align: "center" });
    const contact = [workAreaPhone, workAreaEmail].filter(Boolean).join(" | ");
    if (contact) doc.text(contact, headX, doc.y + 1, { width: headW, align: "center" });
    const lineY = Math.max(doc.y, top + 62) + 8;
    doc.moveTo(MARGIN, lineY).lineWidth(2).strokeColor(INK).lineTo(PAGE_W - MARGIN, lineY).stroke();
    doc.moveTo(MARGIN, lineY + 3).lineWidth(0.6).lineTo(PAGE_W - MARGIN, lineY + 3).stroke();

    // Judul
    doc.y = lineY + 16;
    doc.fillColor(INK).font("Helvetica-Bold").fontSize(14).text("FORMULIR PENGADUAN KONSUMEN", MARGIN, doc.y, { width: CONTENT_W, align: "center", underline: true });
    // Nomor: kata "Nomor :" biasa, nomornya tebal dan bergaris bawah
    const noLabel = "Nomor : ";
    const noValue = text(caseNumber);
    doc.font("Helvetica").fontSize(11);
    const wLabel = doc.widthOfString(noLabel);
    doc.font("Helvetica-Bold");
    const wValue = doc.widthOfString(noValue);
    const noX = (PAGE_W - (wLabel + wValue)) / 2;
    const noY = doc.y + 5;
    doc.font("Helvetica").text(noLabel, noX, noY, { lineBreak: false });
    doc.font("Helvetica-Bold").text(noValue, noX + wLabel, noY, { lineBreak: false, underline: true });
    doc.y = noY + 16;
    const badge = caseNumber ? "BERKAS TERVERIFIKASI & TERDAFTAR" : "BERKAS DITOLAK";
    doc.font("Helvetica-Bold").fontSize(9);
    const bw = doc.widthOfString(badge) + 24;
    const bx = (PAGE_W - bw) / 2;
    const by = doc.y + 6;
    doc.roundedRect(bx, by, bw, 18, 3).lineWidth(0.8).strokeColor(INK).stroke();
    doc.text(badge, bx, by + 5, { width: bw, align: "center" });
    doc.y = by + 30;

    // Isi berkas: judul romawi tebal dengan garis tipis, isi mengalir polos
    const CX = MARGIN;
    const CW = CONTENT_W;
    const newPage = () => {
      doc.addPage();
      doc.y = MARGIN;
    };
    const room = (h) => {
      if (doc.y + h > bottomLimit() - 4) newPage();
    };

    const sectionHeader = (numeral, title) => {
      room(90);
      const y = doc.y + 6;
      doc.fillColor(INK).font("Helvetica-Bold").fontSize(11).text(`${numeral}.  ${title}`, MARGIN, y, { width: CONTENT_W });
      const ly = doc.y + 3;
      doc.moveTo(MARGIN, ly).lineTo(PAGE_W - MARGIN, ly).lineWidth(1).strokeColor(INK).stroke();
      doc.y = ly + 9;
    };
    const subTitle = (title) => {
      room(44);
      doc.fillColor(INK).font("Helvetica-Bold").fontSize(10).text(title, CX, doc.y + 2, { width: CW });
      doc.y += 4;
    };
    const field = (label, value) => {
      const labelW = 175;
      const valueW = CW - labelW - 14;
      doc.font("Helvetica-Bold").fontSize(10);
      const hv = doc.heightOfString(text(value), { width: valueW });
      doc.font("Helvetica");
      const hl = doc.heightOfString(label, { width: labelW });
      const h = Math.max(hv, hl);
      room(h + 4);
      const y = doc.y;
      doc.fillColor(INK).font("Helvetica").text(label, CX, y, { width: labelW });
      doc.text(":", CX + labelW, y, { width: 10 });
      doc.font("Helvetica-Bold").text(text(value), CX + labelW + 14, y, { width: valueW });
      doc.y = y + h + 3;
    };
    // Pemecah baris teks panjang sesuai lebar kolom.
    const wrap = (value, width) => {
      doc.font("Helvetica").fontSize(10);
      const lines = [];
      String(text(value)).split("\n").forEach((para) => {
        const words = para.split(/\s+/).filter(Boolean);
        if (!words.length) {
          lines.push("");
          return;
        }
        let line = "";
        words.forEach((w) => {
          const t = line ? `${line} ${w}` : w;
          if (doc.widthOfString(t) <= width) line = t;
          else {
            if (line) lines.push(line);
            line = w;
          }
        });
        lines.push(line);
      });
      return lines;
    };
    // Teks panjang (kerugian, kronologi, tuntutan) ditulis polos tanpa kotak; dipecah per baris supaya bisa melintas halaman.
    const box = (value) => {
      const lines = wrap(value, CW);
      const lh = doc.currentLineHeight(true) + 2;
      let i = 0;
      while (i < lines.length) {
        room(lh * 2 + 8);
        const availLines = Math.max(1, Math.floor((bottomLimit() - 4 - doc.y) / lh));
        const chunk = lines.slice(i, i + availLines);
        const y = doc.y;
        doc.font("Helvetica").fontSize(10).fillColor(INK);
        chunk.forEach((ln, k) => doc.text(ln, CX, y + k * lh, { width: CW, lineBreak: false }));
        doc.y = y + chunk.length * lh + 6;
        i += chunk.length;
        if (i < lines.length) newPage();
      }
      doc.y += 2;
    };
    const gap = (n = 6) => {
      doc.y += n;
    };

    // I. Pengadu
    sectionHeader("I", "PENGADU / KONSUMEN");
    field("Nama", reporter.name);
    field("NIK", reporter.nik);
    field("Umur", reporter.age ? `${reporter.age} tahun` : "-");
    field("Jenis Kelamin", reporter.gender === "Male" ? "Laki-laki" : reporter.gender === "Female" ? "Perempuan" : reporter.gender);
    field("Alamat", reporter.address);
    field("Kode Pos", reporter.postal_code);
    field("Wilayah", reporter.city_name);
    field("No. Telepon/HP", reporter.phone);
    field("Email", reporter.email);
    gap(6);

    // II. Terlapor
    sectionHeader("II", "YANG DIADUKAN / PELAKU USAHA");
    if (!reportedList.length) {
      doc.fillColor(MUTED).font("Helvetica-Oblique").fontSize(10).text("Belum ada data pihak terlapor yang tercatat.", CX, doc.y);
      doc.y += 6;
    }
    reportedList.forEach((item, i) => {
      if (reportedList.length > 1) {
        room(40);
        doc.fillColor(INK).font("Helvetica-Bold").fontSize(10).text(`Pihak Terlapor #${i + 1}`, CX, doc.y);
        doc.y += 3;
      }
      field("Nama Perusahaan/Usaha", item.company);
      field("Pemilik/Pengurus", item.owner);
      field("Alamat Usaha", item.address);
      field("Kode Pos", item.postal_code);
      field("Wilayah", item.city_name);
      field("No. Telepon/HP", item.phone);
      field("Email", item.email);
      if (i < reportedList.length - 1) {
        doc.moveTo(CX, doc.y + 2).dash(3, { space: 3 }).lineWidth(0.6).strokeColor("#94a3b8").lineTo(CX + CW, doc.y + 2).stroke().undash();
        doc.y += 10;
      }
    });
    gap(6);

    // III. Tentang pengaduan
    sectionHeader("III", "TENTANG PENGADUAN");
    subTitle("1. Jenis Pengaduan");
    field("Objek Aduan", complaint.type);
    subTitle("2. Saat Kejadian");
    field("Tanggal", formatDate(complaint.date));
    field("Waktu", formatTime(complaint.time));
    field("Lokasi", complaint.location);
    subTitle("3. Bentuk Kerugian yang Diderita");
    field("Jenis Kerugian", complaint.loss);
    box(complaint.statement);
    subTitle("4. Bukti-Bukti");
    field("a. Bukti Pembelian (Nota/Bon)", complaint.receipt);
    field("b. Saksi", complaint.witness === "Ada" ? `Ada - Hubungan: ${complaint.witnessRelation || "-"}` : complaint.witness);
    field("c. Barang Bukti Lainnya", complaint.evidence);
    gap(6);

    // IV dan V
    sectionHeader("IV", "KRONOLOGIS KEJADIAN");
    box(chronology);
    gap(6);
    sectionHeader("V", "JENIS TUNTUTAN GANTI RUGI YANG DIINGINKAN");
    box(demandType);
    doc.y += 10;

    // Penutup
    const note = `Dokumen ini diterbitkan secara elektronik melalui Sistem Informasi BPSK Provinsi Banten berdasarkan data yang diinput dan diajukan sendiri oleh pengadu, dan telah melalui proses verifikasi kelengkapan berkas oleh petugas sekretariat pada tanggal ${formatDate(verifiedAt)}. Dokumen ini sah digunakan sebagai bukti registrasi perkara tanpa memerlukan tanda tangan atau cap basah.`;
    doc.font("Helvetica").fontSize(9.5);
    const nh = doc.heightOfString(note, { width: CONTENT_W }) + 24;
    if (doc.y + nh + 24 > bottomLimit()) newPage();
    const ny = doc.y;
    doc.moveTo(MARGIN, ny).lineTo(PAGE_W - MARGIN, ny).lineWidth(0.6).strokeColor("#94a3b8").stroke();
    doc.fillColor(MUTED).font("Helvetica-Oblique").fontSize(9).text(note, MARGIN, ny + 8, { width: CONTENT_W, align: "justify" });
    doc.fillColor(MUTED).font("Helvetica").fontSize(8.5).text(`Dicetak pada: ${formatDate(new Date())}`, MARGIN, doc.y + 6, { width: CONTENT_W, align: "right" });

    doc.end();
  });
