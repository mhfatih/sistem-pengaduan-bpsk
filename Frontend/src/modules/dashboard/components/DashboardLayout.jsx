import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Header from "./Header";
import Sidebar from "./Sidebar";
import ProductTour from "./ProductTour";
import { buildTourSteps } from "../utils/tourSteps";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";
import { PageLoading } from "../../../ui";

// Kerangka halaman setelah login; tiap halaman lazy-load, jadi Suspense dipasang di sini
const DashboardLayout = ({ children }) => {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourPending, setTourPending] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { config } = useAppConfig();

  // Panduan dibedakan menurut tampilan Beranda yang dilihat pengguna (petugas WKP atau masyarakat, sama dengan pages/Dashboard.jsx).
  const isStaff = (user?.work_areas?.length || 0) > 0;
  const { steps, probe } = useMemo(() => buildTourSteps(isStaff, config?.name || "BPSK Banten"), [isStaff, config?.name]);
  const tourKey = user?.id ? `bpsk-tour-v1:${user.id}` : null;

  const tourSeen = () => {
    try {
      return localStorage.getItem(tourKey) === "1";
    } catch {
      return true; // penyimpanan tidak tersedia: jangan membuka otomatis berulang
    }
  };
  const closeTour = () => {
    try {
      localStorage.setItem(tourKey, "1");
    } catch {
      /* abaikan */
    }
    setTourOpen(false);
  };
  const startTour = () => {
    if (pathname === "/dashboard") setTourOpen(true);
    else {
      setTourPending(true);
      navigate("/dashboard");
    }
  };

  // Buka otomatis pada kunjungan pertama ke Beranda (atau saat diminta dari halaman lain), setelah isi Beranda termuat.
  useEffect(() => {
    if (!tourKey || pathname !== "/dashboard" || tourOpen) return undefined;
    if (!tourPending && tourSeen()) return undefined;
    let tries = 0;
    const id = setInterval(() => {
      tries += 1;
      if (document.querySelector(probe)) {
        clearInterval(id);
        setTourPending(false);
        setTourOpen(true);
      } else if (tries > 40) {
        clearInterval(id);
      }
    }, 150);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourKey, pathname, tourPending, tourOpen, probe]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-canvas text-ink">
      <Sidebar
        isCollapsed={isCollapsed}
        setIsCollapsed={setIsCollapsed}
        isMobileOpen={isMobileOpen}
        closeMobileSidebar={() => setIsMobileOpen(false)}
      />

      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
        <Header
          toggleSidebarDesktop={() => setIsCollapsed((v) => !v)}
          toggleSidebarMobile={() => setIsMobileOpen((v) => !v)}
          onStartTour={startTour}
        />
        <main className="min-h-0 flex-1 overflow-y-auto px-4 py-6 md:px-8">
          <Suspense fallback={<PageLoading text="Memuat halaman..." />}>{children}</Suspense>
        </main>
      </div>
      {tourOpen && <ProductTour steps={steps} onClose={closeTour} />}
    </div>
  );
};

export default DashboardLayout;
