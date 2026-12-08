import { useEffect, useState } from "react";
import { getPublic } from "../../modules/config/api";
import { API_BASE_URL } from "../apiClient";
import { fileExtension } from "../utils/fileRef";

// Cache level modul biar GET /config/public cuma sekali walau banyak komponen yang pakai
let cachedConfig = null;
let inFlightFetch = null;

// Semua instance useAppConfig didaftarkan di sini; refetchAppConfig() memberi tahu semuanya biar langsung ter-update
const listeners = new Set();

export const refetchAppConfig = async () => {
  try {
    const res = await getPublic();
    const data = res?.data || null;
    cachedConfig = data;
    listeners.forEach((fn) => fn(data));
    return data;
  } catch (err) {
    console.error("Gagal memuat konfigurasi aplikasi:", err);
    return null;
  }
};

export const useAppConfig = () => {
  const [config, setConfig] = useState(cachedConfig);

  useEffect(() => {
    listeners.add(setConfig);
    // Guard pakai promise in-flight, karena banyak komponen mount hampir bersamaan sebelum fetch pertama selesai
    if (!cachedConfig && !inFlightFetch) {
      inFlightFetch = refetchAppConfig().finally(() => {
        inFlightFetch = null;
      });
    }
    return () => {
      listeners.delete(setConfig);
    };
  }, []);

  const logoUrl = config?.logo_file ? `${API_BASE_URL}/config/file/logo_file` : null;

  // Background badge hanya kalau bukan PNG (PNG biasanya sudah transparan) atau belum ada logo
  const logoIsPng = !!config?.logo_file && fileExtension(config.logo_file) === "png";

  return { config, logoUrl, logoIsPng };
};
