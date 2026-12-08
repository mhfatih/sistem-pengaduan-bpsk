import { apiClient, API_BASE_URL } from "../../shared/apiClient";

export const getAll = (page, perPage, filters = {}) => {
  const params = new URLSearchParams({ page, per_page: perPage });
  if (filters.workAreaId) params.set("work_area_id", filters.workAreaId);
  if (filters.status) params.set("status", filters.status);
  if (filters.caseId) params.set("case_id", filters.caseId);
  if (filters.dateFrom) params.set("date_from", filters.dateFrom);
  if (filters.dateTo) params.set("date_to", filters.dateTo);
  return apiClient(`/courts?${params.toString()}`);
};
export const getById = (id) => apiClient(`/courts/${id}`);
export const create = (data) => apiClient("/courts", { method: "POST", body: data });
export const update = (id, data) => apiClient(`/courts/${id}`, { method: "PUT", body: data });
export const remove = (id) => apiClient(`/courts/${id}`, { method: "DELETE" });
export const schedule = (id, data) => apiClient(`/courts/${id}/schedule`, { method: "PUT", body: data });
export const result = (id, data) => apiClient(`/courts/${id}/result`, { method: "PUT", body: data });

// Berita acara sidang (PDF bertanda tangan) diunggah per sidang.
export const uploadMinutes = (id, file) => {
  const fd = new FormData();
  fd.append("minutes_file", file);
  return apiClient(`/courts/${id}/minutes`, { method: "PUT", body: fd });
};
export const getSummonsUrl = (id) => `${API_BASE_URL}/courts/${id}/summons`;
export const getMinutesUrl = (id) => `${API_BASE_URL}/courts/${id}/file/minutes`;

export const getCases = (status, page, perPage) => apiClient(`/cases?status=${status}&page=${page}&per_page=${perPage}`);
export const getWorkAreas = () => apiClient(`/work-areas?per_page=999`);
