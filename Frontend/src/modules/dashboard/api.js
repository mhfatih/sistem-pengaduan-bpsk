import { apiClient } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const getSummary = (from, to, workAreaId) =>
  apiClient(`/dashboard/summary?from=${from}&to=${to}${workAreaId ? `&work_area_id=${encodeURIComponent(workAreaId)}` : ""}`);
