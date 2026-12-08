// Kerangka dan komponen email bersama; gaya inline dan berbasis tabel biar konsisten di Gmail, Outlook, dan email ponsel

export const BRAND_NAME = "BPSK Provinsi Banten";

// Ikon timbangan samar sebagai latar email, diunggah sekali ke Cloudinary; nggak tampil di Outlook desktop
const WATERMARK_URL = process.env.EMAIL_WATERMARK_URL || "https://res.cloudinary.com/dlg8cj0b/image/upload/bpsk-email/scale-watermark-xs.png";

const COLOR = {
  page: "#f3f4f6",
  card: "#ffffff",
  line: "#e5e7eb",
  soft: "#f9fafb",
  ink: "#111827",
  body: "#4b5563",
  muted: "#6b7280",
  slate700: "#334155",
  slate900: "#0f172a",
  blueSoft: "#dbeafe",
  blue: "#1d4ed8",
};

const TONES = {
  info: { bg: "#eff6ff", border: "#bfdbfe", ink: "#1d4ed8", strong: "#1e3a8a" },
  success: { bg: "#ecfdf5", border: "#a7f3d0", ink: "#047857", strong: "#065f46" },
  danger: { bg: "#fef2f2", border: "#fecaca", ink: "#b91c1c", strong: "#7f1d1d" },
  warning: { bg: "#fffbeb", border: "#fde68a", ink: "#b45309", strong: "#78350f" },
  neutral: { bg: COLOR.soft, border: COLOR.line, ink: COLOR.body, strong: COLOR.ink },
};

const FONT = "'Helvetica Neue', Helvetica, Arial, sans-serif";

// Data pengguna (nama, alamat, alasan, dll.) selalu di-escape sebelum masuk ke HTML email.
export const esc = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export const appUrl = () => (process.env.APP_URL || "").replace(/\/+$/, "");

// Paragraf isi. Argumen `html` dianggap sudah aman (gunakan esc() untuk data pengguna).
export const p = (html, { last = false } = {}) =>
  `<p style="margin:0 0 ${last ? "0" : "16px"} 0;font-size:15px;line-height:26px;color:${COLOR.body};">${html}</p>`;

export const strong = (text) => `<strong style="color:${COLOR.ink};">${esc(text)}</strong>`;

// Teks tebal berwarna sesuai status, mis. DITERIMA / DITOLAK / SELESAI.
export const statusText = (text, tone = "info") => `<strong style="color:${TONES[tone].ink};">${esc(text)}</strong>`;

export const note = (html) => `<p style="margin:20px 0 0 0;font-size:13px;line-height:21px;color:${COLOR.muted};">${html}</p>`;

export const greeting = (name, fallback = "Pelapor") => p(`Halo ${strong(name || fallback)},`);

// Sapaan resmi untuk pihak terlapor.
export const addressee = ({ ownerName, companyName }) =>
  p(
    `Kepada Yth.<br>${strong(ownerName ? `Bapak/Ibu ${ownerName}` : "Pimpinan / Pengurus")}<br><span style="color:${COLOR.muted};">${esc(companyName || "Pihak Terlapor")}</span>`
  );

// Daftar rincian berbentuk kartu abu muda. Tiap baris: [label, nilai, { mono, html }].
export const infoTable = (rows) => {
  const visible = rows.filter(Boolean);
  const cells = visible
    .map(([label, value, opts = {}], i) => {
      const shown = opts.html ? value : esc(value || value === 0 ? value : "-");
      const valueStyle = opts.mono ? "font-family:Consolas,'Courier New',monospace;font-weight:700;" : "font-weight:600;";
      return `<tr>
        <td valign="top" style="padding:12px 16px;${i > 0 ? `border-top:1px solid ${COLOR.line};` : ""}font-size:13px;color:${COLOR.muted};width:38%;">${esc(label)}</td>
        <td valign="top" style="padding:12px 16px;${i > 0 ? `border-top:1px solid ${COLOR.line};` : ""}font-size:14px;line-height:21px;color:${COLOR.ink};${valueStyle}">${shown}</td>
      </tr>`;
    })
    .join("");
  return `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="margin:0 0 20px 0;background-color:${COLOR.soft};border:1px solid ${COLOR.line};border-radius:12px;">${cells}</table>`;
};

// Kotak sorotan: nomor register, alasan penolakan, kode OTP, dsb.
export const callout = ({ tone = "info", label, value, mono = false, big = false, html }) => {
  const t = TONES[tone];
  const valueHtml = html ?? esc(value);
  return `<table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="margin:0 0 20px 0;background-color:${t.bg};border:1px solid ${t.border};border-radius:12px;">
    <tr><td align="center" style="padding:20px 18px;">
      ${label ? `<p style="margin:0 0 6px 0;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${t.ink};">${esc(label)}</p>` : ""}
      <p style="margin:0;font-size:${big ? "30px" : "17px"};line-height:${big ? "38px" : "26px"};font-weight:700;color:${t.strong};${mono ? `font-family:Consolas,'Courier New',monospace;${big ? "letter-spacing:8px;" : "letter-spacing:1px;"}` : ""}">${valueHtml}</p>
    </td></tr>
  </table>`;
};

// Tombol aksi utama (slate bergradasi seperti tombol di aplikasi).
export const button = (href, label) =>
  `<table role="presentation" border="0" cellpadding="0" cellspacing="0" style="margin:16px 0 22px 0;"><tr>
    <td align="center" bgcolor="${COLOR.slate700}" style="border-radius:10px;background-color:${COLOR.slate700};background-image:linear-gradient(135deg,${COLOR.slate700},${COLOR.slate900});">
      <a href="${esc(href)}" target="_blank" style="display:inline-block;padding:13px 28px;font-family:${FONT};font-size:14px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:10px;">${esc(label)}</a>
    </td>
  </tr></table>`;

// Tombol "Buka Aplikasi" bila APP_URL tersedia.
export const openAppButton = (path = "/dashboard", label = "Buka Aplikasi") => {
  const base = appUrl();
  return base ? button(`${base}${path}`, label) : "";
};

// Bungkus isi email dengan kerangka bersama (title, eyebrow, heading, bodyHtml, admin)
export const renderEmail = ({ title, eyebrow, heading, bodyHtml, admin = false }) => `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>${esc(title || heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:${COLOR.page};font-family:${FONT};color:${COLOR.ink};">
  <span style="display:none;visibility:hidden;opacity:0;height:0;width:0;overflow:hidden;mso-hide:all;">${esc(heading)}</span>
  <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0" style="background-color:${COLOR.page};">
    <tr><td align="center" style="padding:32px 12px;">
      <table role="presentation" width="600" border="0" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background-color:${COLOR.card};border:1px solid ${COLOR.line};border-radius:18px;overflow:hidden;">
        <tr>
          <td bgcolor="${COLOR.slate700}" style="background-color:${COLOR.slate700};background-image:linear-gradient(135deg,${COLOR.slate700},${COLOR.slate900});padding:26px 32px;">
            <table role="presentation" width="100%" border="0" cellpadding="0" cellspacing="0"><tr>
              <td valign="middle">
                <p style="margin:0;font-size:19px;line-height:24px;font-weight:700;letter-spacing:0.3px;color:#ffffff;">BPSK Banten</p>
                <p style="margin:3px 0 0 0;font-size:12px;line-height:18px;color:#cbd5e1;">Badan Penyelesaian Sengketa Konsumen &middot; Provinsi Banten</p>
                ${admin ? `<span style="display:inline-block;margin-top:10px;padding:4px 11px;border-radius:999px;background-color:#475569;font-size:11px;font-weight:700;letter-spacing:0.5px;color:#ffffff;">PANEL ADMIN</span>` : ""}
              </td>

            </tr></table>
          </td>
        </tr>
        <tr>
          <td background="${WATERMARK_URL}" bgcolor="#ffffff" style="padding:36px 32px 32px 32px;background-color:#ffffff;background-image:url('${WATERMARK_URL}');background-repeat:no-repeat;background-position:right top;">
            ${eyebrow ? `<span style="display:inline-block;margin:0 0 14px 0;padding:5px 12px;border-radius:999px;background-color:${COLOR.blueSoft};font-size:12px;font-weight:700;color:${COLOR.blue};">${esc(eyebrow)}</span>` : ""}
            <h1 style="margin:0 0 20px 0;font-size:24px;line-height:32px;font-weight:700;color:${COLOR.ink};">${esc(heading)}</h1>
            ${bodyHtml}
          </td>
        </tr>
        <tr>
          <td bgcolor="${COLOR.slate900}" style="background-color:${COLOR.slate900};padding:22px 32px;text-align:center;">
            <p style="margin:0 0 4px 0;font-size:12px;line-height:19px;color:#94a3b8;">Email ini dikirim otomatis oleh sistem ${esc(BRAND_NAME)}. Mohon tidak membalas email ini.</p>
            <p style="margin:0;font-size:11px;line-height:18px;color:#64748b;">&copy; ${new Date().getFullYear()} ${esc(BRAND_NAME)}</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
