import rateLimit from "express-rate-limit";

// Login dibatasi 5x gagal per 15 menit per IP (anti brute force); login berhasil nggak dihitung
export const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Terlalu banyak percobaan login, coba lagi dalam beberapa menit" },
});

// Pembuatan gambar captcha dibatasi per IP supaya endpoint ini tidak bisa dipakai membanjiri memori server.
export const captchaRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Terlalu banyak permintaan captcha, coba lagi sebentar" },
});

// Endpoint chat publik dan tiap pesan memanggil model, jadi dibatasi 20 pesan per menit per IP
export const chatRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Terlalu banyak pesan, coba lagi sebentar" },
});
