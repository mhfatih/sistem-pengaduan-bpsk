import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import "dotenv/config";
import { v4 as uuidv4 } from "uuid";
import crypto from "crypto";
import * as userRepo from "../../user/repository/repository.js";
import * as userService from "../../user/service/service.js";
import * as otpRepo from "../../otp/repository/repository.js";
import * as roleRepo from "../../role/repository/repository.js";
import * as userRoleRepo from "../../userRole/repository/repository.js";
import * as mailer from "./mailer.js";
import { isValidPassword, isValidEmail, MIN_PASSWORD_LENGTH } from "../../../utils/validation.util.js";
import { signAccessToken } from "../../../utils/authToken.util.js";

const JWT_SECRET = process.env.JWT_SECRET;
const APP_URL = process.env.APP_URL;

const BCRYPT_SALT_ROUNDS = 10;
const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 menit
const OTP_RESEND_COOLDOWN_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;
const RESET_TOKEN_EXPIRY = "15m";
const DEFAULT_ROLE_NAME = "User";


const generateAndSendOtp = async (userId, email) => {
  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = await bcrypt.hash(otp, BCRYPT_SALT_ROUNDS);
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MS);

  await otpRepo.upsert(userId, otpRepo.PURPOSE_REGISTER, otpHash, expiresAt);

  // Fire-and-forget, response nggak nunggu SMTP
  mailer.sendOTP(email, otp).catch((err) => console.error("Gagal mengirim email OTP:", err.message));
};

// HMAC dari password hash, bukan hash aslinya, biar hash bcrypt nggak kebuka di JWT link email
const getPasswordFingerprint = (passwordHash) =>
  crypto.createHmac("sha256", JWT_SECRET).update(passwordHash || "").digest("hex");


export const register = async (name, email, password) => {
  if (!name) throw new Error("Nama wajib diisi");
  if (!email) throw new Error("Email wajib diisi");
  if (!isValidPassword(password)) throw new Error(`Password minimal ${MIN_PASSWORD_LENGTH} karakter`);

  const existing = await userRepo.getByEmail(email);
  if (existing?.is_verified) throw new Error("Email sudah terdaftar");

  const hashedPassword = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

  let userId;
  if (existing) {
    // Email yang belum terverifikasi boleh daftar ulang, nama dan password lama ditimpa
    userId = existing.id;
    await userRepo.update(userId, name, email, hashedPassword);
  } else {
    userId = uuidv4();
    await userRepo.create(userId, name, email, hashedPassword, 0);
  }

  await generateAndSendOtp(userId, email);
  return { message: "OTP berhasil dikirim" };
};

export const verifyOtp = async (email, otpInput) => {
  const user = await userRepo.getByEmail(email);
  if (!user) throw new Error("User not found");
  if (user.is_verified) throw new Error("User sudah terverifikasi");

  const otpData = await otpRepo.get(user.id, otpRepo.PURPOSE_REGISTER);
  if (!otpData) throw new Error("OTP not found");
  if (new Date() > new Date(otpData.expires_at)) throw new Error("OTP sudah kadaluarsa");

  // Percobaan salah dibatasi; lewat limit OTP dihapus dan user harus minta baru
  if (otpData.attempts >= MAX_OTP_ATTEMPTS) {
    await otpRepo.remove(user.id, otpRepo.PURPOSE_REGISTER);
    throw new Error("Terlalu banyak percobaan salah, silakan minta OTP baru");
  }

  const isMatch = await bcrypt.compare(otpInput, otpData.otp_hash);
  if (!isMatch) {
    await otpRepo.incrementAttempts(user.id, otpRepo.PURPOSE_REGISTER);
    throw new Error("OTP salah");
  }

  // Role dicek dulu sebelum user ditandai verified, biar kalau gagal user nggak nyangkut setengah jadi
  const role = await roleRepo.getByName(DEFAULT_ROLE_NAME);
  if (!role) throw new Error("Role not found");

  await userRepo.verify(user.id, 1);
  await otpRepo.remove(user.id, otpRepo.PURPOSE_REGISTER);
  await userRoleRepo.create(user.id, role.id);

  // Pakai getAuth biar bentuk datanya sama dengan response login
  const updatedUser = await userService.getAuth(user.id);
  const token = signAccessToken(user.id);

  return { message: "Verifikasi berhasil", user: updatedUser, token };
};

export const resendOtp = async (email) => {
  const user = await userRepo.getByEmail(email);
  if (!user) throw new Error("User not found");
  if (user.is_verified) throw new Error("User sudah terverifikasi");

  const existingOtp = await otpRepo.get(user.id, otpRepo.PURPOSE_REGISTER);
  if (existingOtp) {
    const secondsSinceLastOtp = (Date.now() - new Date(existingOtp.updated_at).getTime()) / 1000;
    if (secondsSinceLastOtp < OTP_RESEND_COOLDOWN_SECONDS) {
      const secondsLeft = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - secondsSinceLastOtp);
      throw new Error(`Tunggu ${secondsLeft} detik`);
    }
  }

  await generateAndSendOtp(user.id, email);
  return { message: "OTP baru berhasil dikirim" };
};


export const login = async (email, password) => {
  if (!email || !password) throw new Error("Email dan password wajib diisi");

  const user = await userRepo.getByEmail(email);
  // Pesan error disamain buat semua kasus gagal biar email terdaftar nggak bisa ditebak
  // Akun tanpa password (dibuat lewat Google) nggak bisa masuk lewat form ini
  const isMatch = Boolean(user?.password) && (await bcrypt.compare(password, user.password));
  if (!user || !isMatch || !user.is_verified) {
    throw new Error("Email atau password salah");
  }

  const token = signAccessToken(user.id);
  const fullUser = await userService.getAuth(user.id);
  return { user: fullUser, token };
};

// Masuk atau daftar memakai akun Google. Access token dari jendela Google diperiksa ke Google: harus diterbitkan untuk
// GOOGLE_CLIENT_ID aplikasi ini. Email yang sudah diverifikasi Google tidak memerlukan OTP lagi.
const googleClient = new OAuth2Client();
const GOOGLE_USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";

const readGoogleProfile = async (accessToken, clientId) => {
  const info = await googleClient.getTokenInfo(accessToken);
  // Token milik aplikasi lain tidak boleh dipakai masuk ke aplikasi ini.
  if (info.aud !== clientId) throw new Error("audience tidak sesuai");
  const res = await fetch(GOOGLE_USERINFO_URL, { headers: { Authorization: `Bearer ${accessToken}` }, signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error("profil tidak dapat dibaca");
  return res.json();
};

export const googleLogin = async (accessToken) => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) throw new Error("Login Google belum dikonfigurasi");
  if (!accessToken || typeof accessToken !== "string") throw new Error("Token Google tidak ditemukan");

  let payload;
  try {
    payload = await readGoogleProfile(accessToken, clientId);
  } catch {
    throw new Error("Verifikasi akun Google gagal, silakan coba lagi");
  }
  if (!payload?.email || payload.email_verified !== true) throw new Error("Email akun Google belum terverifikasi");

  const email = payload.email.toLowerCase();
  let user = await userRepo.getByEmail(email);

  if (!user?.is_verified) {
    const role = await roleRepo.getByName(DEFAULT_ROLE_NAME);
    if (!role) throw new Error("Role not found");
    const name = String(payload.name || email.split("@")[0]).slice(0, 100);
    // Password dikosongkan sampai pemilik akun membuatnya sendiri. Ini juga menghapus password dari pendaftaran yang
    // belum pernah diverifikasi, supaya orang lain yang lebih dulu mendaftarkan email ini tidak bisa ikut masuk.
    const userId = user?.id || uuidv4();
    if (user) {
      await userRepo.update(userId, name, email, null);
      await userRepo.verify(userId, 1);
      await otpRepo.remove(userId, otpRepo.PURPOSE_REGISTER);
    } else {
      await userRepo.create(userId, name, email, null, 1);
    }
    // Role bawaan hanya diberikan bila akun belum punya role sama sekali.
    const current = await userService.getAuth(userId);
    if (!current?.roles?.length) await userRoleRepo.create(userId, role.id);
    user = { id: userId };
  }

  const token = signAccessToken(user.id);
  const fullUser = await userService.getAuth(user.id);
  return { user: fullUser, token };
};

export const changePassword = async (userId, oldPassword, newPassword) => {
  const user = await userRepo.getById(userId);
  if (!user) throw new Error("User not found");

  // Akun yang belum mempunyai password membuatnya tanpa password lama.
  const created = !user.password;
  if (!created) {
    const isMatch = await bcrypt.compare(String(oldPassword || ""), user.password);
    if (!isMatch) throw new Error("Password lama salah");
  }

  if (!isValidPassword(newPassword)) throw new Error(`Password baru minimal ${MIN_PASSWORD_LENGTH} karakter`);

  const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
  await userRepo.changePassword(userId, hashedPassword);
  return { created };
};

// ganti email: OTP dikirim ke alamat baru, email baru dipakai hanya setelah OTP dikonfirmasi

export const requestEmailChange = async (userId, newEmailRaw, password) => {
  const newEmail = String(newEmailRaw || "").trim().toLowerCase();
  if (!newEmail) throw new Error("Email baru wajib diisi");
  if (!isValidEmail(newEmail)) throw new Error("Format email tidak valid");

  const user = await userRepo.getById(userId);
  if (!user) throw new Error("User not found");

  // Konfirmasi password supaya sesi yang terbuka di perangkat lain tidak bisa mengganti email begitu saja.
  if (!user.password) throw new Error("Buat password terlebih dahulu sebelum mengganti email");
  const isMatch = await bcrypt.compare(String(password || ""), user.password);
  if (!isMatch) throw new Error("Password salah");

  if (newEmail === String(user.email).toLowerCase()) throw new Error("Email baru sama dengan email saat ini");
  const taken = await userRepo.getByEmail(newEmail);
  if (taken) throw new Error("Email sudah dipakai akun lain");

  const existing = await otpRepo.get(userId, otpRepo.PURPOSE_EMAIL_CHANGE);
  if (existing) {
    const secondsSince = (Date.now() - new Date(existing.updated_at).getTime()) / 1000;
    if (secondsSince < OTP_RESEND_COOLDOWN_SECONDS) {
      throw new Error(`Tunggu ${Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - secondsSince)} detik`);
    }
  }

  const otp = crypto.randomInt(100000, 1000000).toString();
  const otpHash = await bcrypt.hash(otp, BCRYPT_SALT_ROUNDS);
  await otpRepo.upsert(userId, otpRepo.PURPOSE_EMAIL_CHANGE, otpHash, new Date(Date.now() + OTP_EXPIRY_MS), newEmail);
  mailer.sendEmailChangeOTP(newEmail, otp).catch((err) => console.error("Gagal mengirim OTP ganti email:", err.message));

  return { message: "Kode OTP dikirim ke email baru", email: newEmail };
};

export const confirmEmailChange = async (userId, otpInput) => {
  const request = await otpRepo.get(userId, otpRepo.PURPOSE_EMAIL_CHANGE);
  if (!request) throw new Error("Tidak ada permintaan ganti email, ulangi dari awal");
  if (new Date() > new Date(request.expires_at)) throw new Error("OTP sudah kadaluarsa");

  if (request.attempts >= MAX_OTP_ATTEMPTS) {
    await otpRepo.remove(userId, otpRepo.PURPOSE_EMAIL_CHANGE);
    throw new Error("Terlalu banyak percobaan salah, silakan minta OTP baru");
  }

  const isMatch = await bcrypt.compare(String(otpInput || ""), request.otp_hash);
  if (!isMatch) {
    await otpRepo.incrementAttempts(userId, otpRepo.PURPOSE_EMAIL_CHANGE);
    throw new Error("OTP salah");
  }

  // Dicek lagi: selama menunggu, alamat itu bisa saja sudah dipakai akun lain.
  const taken = await userRepo.getByEmail(request.new_email);
  if (taken && taken.id !== userId) {
    await otpRepo.remove(userId, otpRepo.PURPOSE_EMAIL_CHANGE);
    throw new Error("Email sudah dipakai akun lain");
  }

  await userRepo.updateEmail(userId, request.new_email);
  await otpRepo.remove(userId, otpRepo.PURPOSE_EMAIL_CHANGE);
  const user = await userService.getAuth(userId);
  return { message: "Email berhasil diganti", user };
};

export const forgotPassword = async (email) => {
  const user = await userRepo.getByEmail(email);
  // Pesan sukses tetap dikirim walau email nggak ada (cegah user enumeration)
  const genericResponse = { message: "Jika email terdaftar, link reset akan dikirim" };
  if (!user) return genericResponse;

  const resetToken = jwt.sign(
    { id: user.id, pwFingerprint: getPasswordFingerprint(user.password), type: "reset" },
    JWT_SECRET,
    { expiresIn: RESET_TOKEN_EXPIRY }
  );
  const resetLink = `${APP_URL}/reset-password?token=${resetToken}`;

  await mailer.resetPassword(email, resetLink);
  return genericResponse;
};

export const resetPassword = async (token, newPassword) => {
  let decoded;
  try {
    decoded = jwt.verify(token, JWT_SECRET);
    if (decoded.type !== "reset") throw new Error("Token tidak valid");
  } catch {
    throw new Error("Token tidak valid atau kadaluarsa");
  }

  const user = await userRepo.getById(decoded.id);
  if (!user) throw new Error("Token tidak valid");
  if (getPasswordFingerprint(user.password) !== decoded.pwFingerprint) {
    // Password udah diganti sejak token ini dibuat -> token lama gak berlaku lagi.
    throw new Error("Token sudah tidak berlaku");
  }

  if (!isValidPassword(newPassword)) throw new Error(`Password minimal ${MIN_PASSWORD_LENGTH} karakter`);

  const hashedPassword = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
  await userRepo.changePassword(user.id, hashedPassword);
  return { message: "Password berhasil direset" };
};
