import { apiClient } from "../../shared/apiClient";

export const getKnowledge = () => apiClient("/chat/admin/knowledge");
export const createKnowledge = (data) => apiClient("/chat/admin/knowledge", { method: "POST", body: data });
export const updateKnowledge = (id, data) => apiClient(`/chat/admin/knowledge/${id}`, { method: "PUT", body: data });
export const removeKnowledge = (id) => apiClient(`/chat/admin/knowledge/${id}`, { method: "DELETE" });

export const getLogs = (search, status, page, perPage) => {
  const params = new URLSearchParams({ page, per_page: perPage });
  if (search) params.set("search", search);
  if (status) params.set("status", status);
  return apiClient(`/chat/admin/logs?${params.toString()}`);
};
export const removeLog = (id) => apiClient(`/chat/admin/logs/${id}`, { method: "DELETE" });
