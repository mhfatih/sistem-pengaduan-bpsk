import { apiClient, API_BASE_URL } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const getFileUrl = (id, field) => `${API_BASE_URL}/cases/${id}/file/${field}`;
export const getCasePdfUrl = (id) => `${API_BASE_URL}/cases/${id}/pdf`;
export const getAll = (search, status, page, perPage, scope = "") => apiClient(`/cases?search=${search}&status=${status}&page=${page}&per_page=${perPage}${scope ? `&scope=${scope}` : ""}`);
export const getReportUrl = ({ dateFrom, dateTo, status, workAreaId } = {}) => {
  const params = new URLSearchParams();
  if (dateFrom) params.set("date_from", dateFrom);
  if (dateTo) params.set("date_to", dateTo);
  if (status) params.set("status", status);
  if (workAreaId) params.set("work_area_id", workAreaId);
  const qs = params.toString();
  return `${API_BASE_URL}/cases/report${qs ? `?${qs}` : ""}`;
};
export const getPublicStats = () => apiClient("/cases/public/stats");
export const getById = (id) => apiClient(`/cases/${id}`);
export const create = () => apiClient("/cases", { method: "POST" });
export const remove = (id) => apiClient(`/cases/${id}`, { method: "DELETE" });

export const getCities = () => apiClient(`/cities/options`);
export const getReporter = (id) => apiClient(`/cases/${id}/reporter`);
export const updateReporter = (id, data) => apiClient(`/cases/${id}/reporter`, { method: "PUT", body: data });
export const getReported = (id) => apiClient(`/case-reported?case_id=${id}&per_page=999`);
export const updateReported = (id, data) => apiClient(`/case-reported/${id}/bulk`, { method: "PUT", body: data });
export const getComplaint = (id) => apiClient(`/cases/${id}/complaint`);
export const updateComplaint = (id, data) => apiClient(`/cases/${id}/complaint`, { method: "PUT", body: data });
export const getChronology = (id) => apiClient(`/cases/${id}/chronology`);
export const updateChronology = (id, data) => apiClient(`/cases/${id}/chronology`, { method: "PUT", body: data });

export const sendCase = (id) => apiClient(`/cases/${id}/send`, { method: "PUT" });
export const verifyCase = (id, data) => apiClient(`/cases/${id}/verify`, { method: "PUT", body: data });
export const completeCase = (id, data) => apiClient(`/cases/${id}/complete`, { method: "PUT", body: data });
export const withdrawCase = (id) => apiClient(`/cases/${id}/withdraw`, { method: "PUT" });

export const getCourts = (id) => apiClient(`/courts?case_id=${id}&per_page=999`);
export const createCourt = (data) => apiClient(`/courts`, { method: "POST", body: data });
export const deleteCourt = (id) => apiClient(`/courts/${id}`, { method: "DELETE" });