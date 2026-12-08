import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// React Router nggak reset scroll saat pindah halaman, jadi dikembalikan ke atas di sini
const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

export default ScrollToTop;
