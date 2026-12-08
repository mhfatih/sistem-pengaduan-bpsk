import { useEffect, useState } from "react";

// URL blob lokal buat pratinjau file yang belum diunggah; di-revoke tiap ganti file atau unmount
export const useObjectUrl = (file) => {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!file) {
      setUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  return url;
};
