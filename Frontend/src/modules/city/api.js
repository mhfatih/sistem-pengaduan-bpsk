import { apiClient } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const getAll = (search, page, perPage, workAreaId = "") => apiClient(`/cities?search=${search}&page=${page}&per_page=${perPage}${workAreaId ? `&work_area_id=${workAreaId}` : ""}`);
export const getById = (id) => apiClient(`/cities/${id}`);
export const create = (data) => apiClient("/cities", { method: "POST", body: data });
export const update = (id, data) => apiClient(`/cities/${id}`, { method: "PUT", body: data });
export const remove = (id) => apiClient(`/cities/${id}`, { method: "DELETE" });