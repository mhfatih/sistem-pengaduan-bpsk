import { ICONS } from "../constants/icons";
import { useModuleIcons } from "./useModuleIcons";

// Ikon modul sesuai pengaturan di database (sama dengan menu sidebar); kalau belum ada pakai ikon cadangan
export const useModuleIcon = (code, Fallback) => {
  const icons = useModuleIcons();
  return (code && ICONS[icons[code]]) || Fallback || null;
};
