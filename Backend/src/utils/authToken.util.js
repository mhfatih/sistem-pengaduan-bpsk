import jwt from "jsonwebtoken";
import "dotenv/config";

const JWT_SECRET = process.env.JWT_SECRET;
const isProd = process.env.NODE_ENV === "production";

// Token berlaku 1 jam sejak terakhir dipakai (idle timeout); di-resign tiap request terautentikasi (lihat auth.middleware.js)
export const ACCESS_TOKEN_EXPIRY_MS = 60 * 60 * 1000; // 1 jam

export const authCookieOptions = {
  httpOnly: true,
  secure: isProd,
  sameSite: isProd ? "none" : "lax",
  maxAge: ACCESS_TOKEN_EXPIRY_MS,
};

export const signAccessToken = (userId) =>
  jwt.sign({ id: userId, type: "access" }, JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY_MS / 1000 });

// clearCookie butuh atribut (secure/sameSite/path) yang sama persis dengan saat set cookie
export const setAuthCookie = (res, token) => res.cookie("token", token, authCookieOptions);
export const clearAuthCookie = (res) => res.clearCookie("token", authCookieOptions);
