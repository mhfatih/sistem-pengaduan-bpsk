import "dotenv/config";
import * as service from "../service/service.js";
import { asyncHandler } from "../../../utils/asyncHandler.js";
import { setAuthCookie, clearAuthCookie } from "../../../utils/authToken.util.js";
import { createCaptcha, verifyCaptcha } from "../../../utils/captcha.util.js";

export const register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;
    const data = await service.register(name, email, password);
    return res.status(201).json(data);
});

export const verifyOtp = asyncHandler(async (req, res) => {
    const { email, otp } = req.body;
    const data = await service.verifyOtp(email, otp);
    setAuthCookie(res, data.token);
    return res.status(200).json({ message: data.message, user: data.user });
});

export const resendOtp = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const data = await service.resendOtp(email);
    return res.status(200).json(data);
});

export const getCaptcha = (req, res) => {
    const { id, svg } = createCaptcha();
    res.set("Cache-Control", "no-store");
    return res.status(200).json({ id, image: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}` });
};

export const login = asyncHandler(async (req, res) => {
    const { email, password, captcha_id, captcha_answer } = req.body;
    if (!verifyCaptcha(captcha_id, captcha_answer)) throw new Error("Kode captcha salah atau kedaluwarsa");
    const { token, user } = await service.login(email, password);
    setAuthCookie(res, token);
    return res.status(200).json({ message: "Login berhasil", user });
});

// Client ID bukan rahasia; frontend mengambilnya dari sini supaya cukup diatur di satu tempat.
export const googleConfig = (req, res) => res.status(200).json({ client_id: process.env.GOOGLE_CLIENT_ID || null });

export const googleLogin = asyncHandler(async (req, res) => {
    const { token, user } = await service.googleLogin(req.body.access_token);
    setAuthCookie(res, token);
    return res.status(200).json({ message: "Login berhasil", user });
});

export const logout = (req, res) => {
  clearAuthCookie(res);
  return res.status(200).json({ message: "Logout berhasil" });
};

export const changePassword = asyncHandler(async (req, res) => {
    const userId = req.user.id;
    const { old_password, new_password } = req.body;
    const { created } = await service.changePassword(userId, old_password, new_password);
    // Membuat password pertama kali tidak mengakhiri sesi; mengganti password mengharuskan masuk kembali.
    if (created) return res.status(200).json({ message: "Password berhasil dibuat" });
    clearAuthCookie(res);
    return res.status(200).json({ message: "Password berhasil diganti, silakan login kembali" });
});

export const requestEmailChange = asyncHandler(async (req, res) => {
    const { new_email, password } = req.body;
    const data = await service.requestEmailChange(req.user.id, new_email, password);
    return res.status(200).json(data);
});

export const confirmEmailChange = asyncHandler(async (req, res) => {
    const { otp } = req.body;
    const data = await service.confirmEmailChange(req.user.id, otp);
    return res.status(200).json(data);
});

export const forgotPassword = asyncHandler(async (req, res) => {
    const { email } = req.body;
    const data = await service.forgotPassword(email);
    return res.status(200).json(data);
});

export const resetPassword = asyncHandler(async (req, res) => {
    const { token, new_password } = req.body;
    const data = await service.resetPassword(token, new_password);
    return res.status(200).json(data);
});
