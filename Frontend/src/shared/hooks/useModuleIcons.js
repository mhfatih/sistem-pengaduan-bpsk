import { useEffect, useState } from "react";
import { getAll } from "../../modules/module/api";

// Cache level modul: query ikon cuma sekali per sesi dan ikut berubah kalau ikon modul diganti
let cachedIconsByCode = null;

export const useModuleIcons = () => {
  const [iconsByCode, setIconsByCode] = useState(cachedIconsByCode || {});

  useEffect(() => {
    if (cachedIconsByCode) return;
    let mounted = true;

    getAll("", 1, 100)
      .then((res) => {
        const list = res?.data || res || [];
        const map = {};
        (Array.isArray(list) ? list : []).forEach((m) => {
          if (m?.code) map[m.code] = m.icon || "";
        });
        cachedIconsByCode = map;
        if (mounted) setIconsByCode(map);
      })
      .catch((err) => {
        console.error("Gagal memuat ikon module:", err);
      });

    return () => {
      mounted = false;
    };
  }, []);

  return iconsByCode;
};
