import { apiClient } from "../../shared/apiClient";

export const getAll = (search, workAreaId, role, page, perPage) => {
  const params = new URLSearchParams({ page, per_page: perPage });
  if (search) params.set("search", search);
  if (workAreaId) params.set("work_area_id", workAreaId);
  if (role) params.set("role", role);
  return apiClient(`/officers?${params.toString()}`);
};
// Pilihan petugas aktif pada satu wilayah kerja, dipakai dropdown pada form sidang.
export const getOptions = (workAreaId) => apiClient(`/officers/options?work_area_id=${workAreaId}`);
export const create = (data) => apiClient("/officers", { method: "POST", body: data });
export const update = (id, data) => apiClient(`/officers/${id}`, { method: "PUT", body: data });
export const remove = (id) => apiClient(`/officers/${id}`, { method: "DELETE" });
export const getWorkAreas = () => apiClient("/work-areas/options");
