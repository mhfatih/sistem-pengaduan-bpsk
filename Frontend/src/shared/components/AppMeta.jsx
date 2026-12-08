import { useEffect } from "react";
import { useAppConfig } from "../hooks/useAppConfig";

const AppMeta = () => {
  const { config, logoUrl } = useAppConfig();

  useEffect(() => {
    if (config?.name) {
      document.title = config.name;
    }
  }, [config?.name]);

  useEffect(() => {
    if (!logoUrl) return;
    let link = document.querySelector("link[rel='icon']");
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = logoUrl;
  }, [logoUrl]);

  return null;
};

export default AppMeta;
