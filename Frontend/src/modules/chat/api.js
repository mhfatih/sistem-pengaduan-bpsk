import { apiClient } from "../../shared/apiClient";

export const sendMessage = (message, sessionId) =>
  apiClient("/chat", { method: "POST", body: { message, sessionId } });
