import crypto from "crypto";

// CAPTCHA teks: gambar SVG dibuat di server, jawaban disimpan di memori dan sekali pakai
const CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // tanpa huruf/angka yang mudah tertukar (0/O, 1/I)
const LENGTH = 5;
const TTL_MS = 5 * 60 * 1000;
const MAX_STORED = 5000;
const WIDTH = 160;
const HEIGHT = 56;

const store = new Map(); // id -> { answer, expires }

const rand = (min, max) => min + crypto.randomInt(0, 10000) / 10000 * (max - min);
const pick = (arr) => arr[crypto.randomInt(0, arr.length)];

const sweep = () => {
  const now = Date.now();
  for (const [id, v] of store) if (v.expires < now) store.delete(id);
  // Batas atas supaya memori tidak membengkak kalau endpoint dibanjiri permintaan.
  while (store.size > MAX_STORED) store.delete(store.keys().next().value);
};

const COLORS = ["#1e293b", "#0f766e", "#1d4ed8", "#9333ea", "#b45309", "#be123c"];

const buildSvg = (text) => {
  const parts = [];
  parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">`);
  parts.push(`<rect width="100%" height="100%" fill="#f1f5f9"/>`);
  // garis pengganggu di belakang huruf
  for (let i = 0; i < 4; i++) {
    parts.push(`<path d="M${rand(0, 20).toFixed(1)} ${rand(5, 50).toFixed(1)} Q${rand(50, 110).toFixed(1)} ${rand(0, 56).toFixed(1)} ${rand(140, 160).toFixed(1)} ${rand(5, 50).toFixed(1)}" stroke="${pick(COLORS)}" stroke-opacity="0.35" stroke-width="1.4" fill="none"/>`);
  }
  const step = (WIDTH - 24) / LENGTH;
  [...text].forEach((ch, i) => {
    const x = 16 + i * step + rand(-2, 2);
    const y = 37 + rand(-5, 5);
    const rot = rand(-22, 22).toFixed(1);
    const size = Math.round(rand(27, 34));
    parts.push(
      `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-family="Verdana, Arial, sans-serif" font-weight="700" font-size="${size}" fill="${pick(COLORS)}" transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})">${ch}</text>`
    );
  });
  // garis dan titik di atas huruf
  for (let i = 0; i < 3; i++) {
    parts.push(`<line x1="${rand(0, 40).toFixed(1)}" y1="${rand(5, 50).toFixed(1)}" x2="${rand(110, 160).toFixed(1)}" y2="${rand(5, 50).toFixed(1)}" stroke="${pick(COLORS)}" stroke-opacity="0.55" stroke-width="1.2"/>`);
  }
  for (let i = 0; i < 40; i++) {
    parts.push(`<circle cx="${rand(0, WIDTH).toFixed(1)}" cy="${rand(0, HEIGHT).toFixed(1)}" r="${rand(0.6, 1.4).toFixed(1)}" fill="${pick(COLORS)}" fill-opacity="0.5"/>`);
  }
  parts.push("</svg>");
  return parts.join("");
};

export const isCaptchaEnabled = () => String(process.env.CAPTCHA_ENABLED ?? "true").toLowerCase() !== "false";

export const createCaptcha = () => {
  sweep();
  const text = Array.from({ length: LENGTH }, () => pick([...CHARS])).join("");
  const id = crypto.randomUUID();
  store.set(id, { answer: text, expires: Date.now() + TTL_MS });
  return { id, svg: buildSvg(text) };
};

// Satu kode hanya bisa dicoba sekali: begitu diperiksa (benar atau salah) langsung dihapus, jadi tidak bisa ditebak berulang.
export const verifyCaptcha = (id, answer) => {
  if (!isCaptchaEnabled()) return true;
  const entry = id ? store.get(id) : null;
  if (id) store.delete(id);
  if (!entry || entry.expires < Date.now()) return false;
  return String(answer || "").trim().toUpperCase() === entry.answer;
};
