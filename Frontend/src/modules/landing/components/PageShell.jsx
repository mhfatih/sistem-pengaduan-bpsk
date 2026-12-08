import React, { useEffect, useState } from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { trackVisit } from "../api";

// Bungkus standar halaman landing; hitungan pengunjung hari ini di-track di sini biar kepasang di semua halaman
const PageShell = ({ children }) => {
  const [visitorCount, setVisitorCount] = useState(null);

  useEffect(() => {
    trackVisit()
      .then((res) => setVisitorCount(res?.data?.total_visits ?? null))
      .catch((err) => console.error("Gagal mencatat kunjungan:", err));
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-canvas">
      <Navbar />
      {children}
      <Footer visitorCount={visitorCount} />
    </div>
  );
};

export default PageShell;
