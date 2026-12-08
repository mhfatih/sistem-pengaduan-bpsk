import { apiClient } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const getAll = (page, perPage) => apiClient(`/menus?page=${page}&per_page=${perPage}`);
export const getById = (id) => apiClient(`/menus/${id}`);
export const create = (data) => apiClient("/menus", { method: "POST", body: data });
export const update = (id, data) => apiClient(`/menus/${id}`, { method: "PUT", body: data });
export const remove = (id) => apiClient(`/menus/${id}`, { method: "DELETE" });
export const getNavigation = () => apiClient("/menus/navigation");

export const getModules = (page, perPage) => apiClient(`/modules?page=${page}&per_page=${perPage}`);