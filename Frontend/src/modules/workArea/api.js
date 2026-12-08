import { apiClient } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const getAllPublic = () => apiClient("/work-areas/public");
export const getOptions = () => apiClient("/work-areas/options");
export const getAll = (search, page, perPage) => apiClient(`/work-areas?search=${search}&page=${page}&per_page=${perPage}`);
export const getById = (id) => apiClient(`/work-areas/${id}`);
export const create = (data) => apiClient("/work-areas", { method: "POST", body: data });
export const update = (id, data) => apiClient(`/work-areas/${id}`, { method: "PUT", body: data });
export const remove = (id) => apiClient(`/work-areas/${id}`, { method: "DELETE" });
export const resolveMapLink = (url) => apiClient(`/work-areas/utils/resolve-map-link?url=${encodeURIComponent(url)}`);
export const getCities = () => apiClient(`/cities/options`);