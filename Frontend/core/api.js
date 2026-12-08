import { apiClient } from "../../shared/apiClient";

export const getAll = (page = 1, perPage = 10) => apiClient(`/modules?page=${page}&per_page=${perPage}`);
export const getById = (id) => apiClient(`/modules/${id}`);
export const create = (data) => apiClient("/modules", { method: "POST", body: data });
export const update = (id, data) => apiClient(`/modules/${id}`, { method: "PUT", body: data });
export const remove = (id) => apiClient(`/modules/${id}`, { method: "DELETE" });
