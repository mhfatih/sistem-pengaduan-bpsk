import { apiClient } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const getPublic = () => apiClient("/config/public");
export const get = () => apiClient("/config");
export const update = (formData) => apiClient("/config", { method: "PUT", body: formData });
export const viewFile = (field) => apiClient(`/config/file/${field}`);
