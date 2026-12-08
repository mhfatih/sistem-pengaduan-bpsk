import React from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import { cn } from "../../../ui";
import { useAuth } from "../../../shared/hooks/useAuth";

// Halaman utama tiap menu: label, dan induk menu bila berada di dalam grup (mengikuti sidebar).
const SECTIONS = {
  "/dashboard": { label: "Beranda" },
  "/cases": { label: "Pengaduan" },
  "/courts": { label: "Persidangan" },
  "/cities": { label: "Kabupaten/Kota", group: "Master Data" },
  "/work-areas": { label: "Wilayah Kerja", group: "Master Data" },
  "/officers": { label: "Daftar Petugas", group: "Master Data" },
  "/menus": { label: "Menu", group: "Pengaturan" },
  "/modules": { label: "Modul", group: "Pengaturan" },
  "/users": { label: "Pengguna", group: "Pengaturan" },
  "/roles": { label: "Role", group: "Pengaturan" },
  "/chatbot": { label: "Chatbot", group: "Pengaturan" },
  "/config": { label: "Konfigurasi", group: "Pengaturan" },
  "/profile": { label: "Profil saya" },
  "/change-password": { label: "Ganti password" },
};

// Nama halaman anak, mis. /cases/:id/view -> "Detail".
const SUB_LABELS = {
  view: "Detail",
  edit: "Ubah",
  reporter: "Data pelapor",
  reported: "Data terlapor",
  complaint: "Data pengaduan",
  chronology: "Kronologi dan tuntutan",
  verify: "Verifikasi",
  complete: "Penyelesaian",
  schedule: "Atur jadwal",
  result: "Hasil sidang",
};

const buildTrail = (pathname) => {
  const segments = pathname.split("/").filter(Boolean);
  const root = `/${segments[0] || "dashboard"}`;
  const section = SECTIONS[root];
  if (!section) return [];

  const trail = [{ label: "Beranda", to: "/dashboard" }];
  if (root === "/dashboard") return [{ label: "Beranda" }];
  if (section.group) trail.push({ label: section.group });

  const sub = SUB_LABELS[segments[segments.length - 1]];
  const hasSub = segments.length > 1 && sub;
  trail.push({ label: section.label, to: hasSub ? root : undefined });
  if (hasSub) trail.push({ label: sub });
  return trail;
};

// Jejak halaman di bilah atas, mis. "Beranda / Pengaduan / Detail".
const Breadcrumb = ({ className }) => {
  const { pathname } = useLocation();
  const { user } = useAuth();
  let trail = buildTrail(pathname);
  // Akun tanpa password membuka halaman yang sama untuk membuat password pertamanya.
  if (pathname === "/change-password" && user?.has_password === false) {
    trail = trail.map((item, i) => (i === trail.length - 1 ? { ...item, label: "Buat password" } : item));
  }
  if (trail.length === 0) return null;

  return (
    <nav aria-label="Jejak halaman" className={cn("min-w-0", className)}>
      <ol className="flex min-w-0 items-center gap-1.5 text-sm">
        {trail.map((item, i) => {
          const last = i === trail.length - 1;
          return (
            <li key={`${item.label}-${i}`} className={cn("flex min-w-0 items-center gap-1.5", !last && i > 0 && "hidden sm:flex")}>
              {i > 0 && <ChevronRight size={14} className="shrink-0 text-faint" />}
              {i === 0 && <Home size={14} className="shrink-0 text-faint" />}
              {item.to && !last ? (
                <Link to={item.to} className="truncate text-muted transition hover:text-ink">
                  {item.label}
                </Link>
              ) : (
                <span className={cn("truncate", last ? "font-medium text-ink" : "text-muted")} aria-current={last ? "page" : undefined}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumb;
