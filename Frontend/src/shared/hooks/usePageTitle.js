import { useEffect } from "react";
import { useAppConfig } from "./useAppConfig";

// Cleanup balikin ke nama base, karena AppMeta cuma set document.title saat config.name berubah
export const usePageTitle = (pageName) => {
  const { config } = useAppConfig();
  const baseName = config?.name || "BPSK Banten";

  useEffect(() => {
    document.title = pageName ? `${baseName} - ${pageName}` : baseName;
    return () => {
      document.title = baseName;
    };
  }, [baseName, pageName]);
};
