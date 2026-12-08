import { useContext } from "react";
import { ToastContext } from "../context/toastContextInstance";

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast harus dipakai di dalam <ToastProvider>");
  return ctx;
};
