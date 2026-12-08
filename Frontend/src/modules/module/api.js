import { apiClient } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const getAll = (search, page, perPage) => apiClient(`/modules?search=${search}&page=${page}&per_page=${perPage}`);
export const getById = (id) => apiClient(`/modules/${id}`);
export const create = (data) => apiClient("/modules", { method: "POST", body: data });
export const update = (id, data) => apiClient(`/modules/${id}`, { method: "PUT", body: data });
export const remove = (id) => apiClient(`/modules/${id}`, { method: "DELETE" });