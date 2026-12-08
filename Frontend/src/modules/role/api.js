import { apiClient } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const getAll = (search, page, perPage) => apiClient(`/roles?search=${search}&page=${page}&per_page=${perPage}`);
export const getById = (id) => apiClient(`/roles/${id}`);
export const create = (data) => apiClient("/roles", { method: "POST", body: data });
export const update = (id, data) => apiClient(`/roles/${id}`, { method: "PUT", body: data });
export const remove = (id) => apiClient(`/roles/${id}`, { method: "DELETE" });

export const getPermissions = (page, perPage) => apiClient(`/permissions?page=${page}&per_page=${perPage}`);
export const getRolePermissions = (roleId) => apiClient(`/role-permissions?role_id=${roleId}&per_page=999`);
export const updateRolePermissionsBulk = (roleId, data) => apiClient(`/role-permissions/${roleId}/bulk`, { method: "PUT", body: data });