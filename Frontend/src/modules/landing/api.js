import { apiClient } from "../../shared/apiClient";

export const trackVisit = () => apiClient("/visits/track", { method: "POST" });
export const getVisitCount = () => apiClient("/visits");
