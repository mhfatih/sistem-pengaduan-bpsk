import { apiClient } from "../../shared/apiClient";

export const checkAuth = () => apiClient("/me");
export const getAll = (search, roleId, workAreaId, page, perPage, sort = "") => apiClient(`/users?search=${search}&role_id=${roleId}&work_area_id=${workAreaId}&page=${page}&per_page=${perPage}&sort=${sort}`);
export const getById = (id) => apiClient(`/users/${id}`);
export const create = (data) => apiClient("/users", { method: "POST", body: data });
export const update = (id, data) => apiClient(`/users/${id}`, { method: "PUT", body: data });
export const remove = (id) => apiClient(`/users/${id}`, { method: "DELETE" });

export const getRoles = (page = 1, perPage = 999) => apiClient(`/roles?page=${page}&per_page=${perPage}`);
export const getUserRoles = (userId) => apiClient(`/user-roles?user_id=${userId}&per_page=999`);
export const updateBulkRoles = (userId, roleIds) => {
    const payload = { items: roleIds.map((id) => ({ role_id: id })) };
    return apiClient(`/user-roles/${userId}/bulk`, { method: "PUT", body: payload, });
};

export const getWorkAreas = (page, perPage) => apiClient(`/work-areas?page=${page}&per_page=${perPage}`);
export const getUserWorkAreas = (userId) => apiClient(`/user-work-areas?user_id=${userId}&per_page=999`);
export const updateBulkWorkAreas = (userId, workAreaIds) => {
    const payload = { items: workAreaIds.map((id) => ({ work_area_id: id })) };
    return apiClient(`/user-work-areas/${userId}/bulk`, { method: "PUT", body: payload, });
};