import { apiClient } from "../../shared/apiClient";

export const login = (data) => apiClient("/auth/login", { method: "POST", body: data });
export const getCaptcha = () => apiClient("/auth/captcha");
export const register = (data) => apiClient("/auth/register", { method: "POST", body: data });
export const verifyOtp = (data) => apiClient("/auth/verify-otp", { method: "POST", body: data });
export const resendOtp = (data) => apiClient("/auth/resend-otp", { method: "POST", body: data });
export const forgotPassword = (data) => apiClient("/auth/forgot-password", { method: "POST", body: data });
export const resetPassword = (data) => apiClient("/auth/reset-password", { method: "POST", body: data });
export const getGoogleConfig = () => apiClient("/auth/google/config");
export const googleLogin = (data) => apiClient("/auth/google", { method: "POST", body: data });
export const logout = () => apiClient("/auth/logout", { method: "POST" });
export const checkAuth = () => apiClient("/me");
