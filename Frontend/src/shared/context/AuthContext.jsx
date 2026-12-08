import { useCallback, useEffect, useRef, useState } from "react";
import { checkAuth } from "../../modules/auth/api";
import { AuthContext } from "./authContextInstance";

// checkAuth() dipusatkan di sini dan dibagi lewat context (useAuth), biar /api/me nggak ditembak berkali-kali
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isAuth, setIsAuth] = useState(false);
  const [loading, setLoading] = useState(true);
  const loadedOnce = useRef(false);

  // Layar "Memverifikasi akun..." cuma muncul di pemeriksaan pertama; penyegaran berikutnya diam-diam biar halaman nggak ikut jadi spinner
  const refetch = useCallback(async () => {
    try {
      if (!loadedOnce.current) setLoading(true);
      const res = await checkAuth();
      setUser(res?.user || null);
      setIsAuth(true);
      loadedOnce.current = true;
    } catch {
      setUser(null);
      setIsAuth(false);
      loadedOnce.current = false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refetch();
  }, [refetch]);

  const permissions = user?.permissions || [];

  return (
    <AuthContext.Provider value={{ user, permissions, isAuth, loading, refetch }}>
      {children}
    </AuthContext.Provider>
  );
};
