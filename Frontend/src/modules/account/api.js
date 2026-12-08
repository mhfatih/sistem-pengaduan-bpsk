import { apiClient } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const changePassword = (data) => apiClient(`/auth/change-password`, { method: "PUT", body: data });

export const requestEmailChange = (data) => apiClient(`/auth/change-email/request`, { method: "POST", body: data });
export const confirmEmailChange = (data) => apiClient(`/auth/change-email/confirm`, { method: "POST", body: data });

export const getProfile = () => apiClient("/profile");
export const updateProfile = (data) => apiClient("/profile", { method: "PUT", body: data });
export const getCities = () => apiClient(`/cities/options`);
// Foto profil: diunggah sebagai FormData, ditampilkan lewat blob karena endpoint-nya mewajibkan login.
export const uploadProfilePicture = (file) => {
  const form = new FormData();
  form.append("picture", file);
  return apiClient("/profile/picture", { method: "PUT", body: form });
};
export const deleteProfilePicture = () => apiClient("/profile/picture", { method: "DELETE" });
