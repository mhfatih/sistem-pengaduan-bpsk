import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Clock3, FileCheck2, Moon, ShieldCheck, Sun, Terminal } from "lucide-react";
import { API_BASE_URL } from "../../../shared/apiClient";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";
import { useTheme } from "../../../shared/hooks/useTheme";

const HIGHLIGHTS = [
  { icon: FileCheck2, text: "Ajukan pengaduan secara daring, tanpa antre" },
  { icon: Clock3, text: "Pantau setiap tahapan langsung dari akun Anda" },
  { icon: ShieldCheck, text: "Data pribadi dan dokumen Anda terlindungi" },
];

const AuthLayout = ({ children }) => {
  const [mounted, setMounted] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { config, logoUrl, logoIsPng } = useAppConfig();
  const appName = config?.name || "BPSK Banten";

  // Animasi intro: foto latar fade-in, kartu form masuk sedikit belakangan
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    const fallback = setTimeout(() => setMounted(true), 500);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(fallback);
    };
  }, []);

  return (
    <div className="relative min-h-screen flex">
      <div
        className={`absolute inset-0 md:relative md:w-1/2 transition-opacity duration-700 ease-out ${
          mounted ? "opacity-100" : "opacity-0"
        }`}
      >
        <img
          src={`${API_BASE_URL}/config/file/auth_picture_file`}
          alt="Auth"
          className="object-cover h-full w-full dark:brightness-75 dark:saturate-150"
        />
        {/* Overlay gradasi gelap tipis biar teks form kebaca; di dark mode ditambah wash gelap merata karena fotonya pucat */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-slate-900/15 to-transparent dark:from-canvas/80 dark:via-canvas/50 dark:to-canvas/20" />
        <div className="absolute inset-0 bg-black/20 md:hidden" />
        {/* Di desktop gradasi bawah dipertebal supaya teks panel kiri tetap kebaca */}
        <div className="absolute inset-0 hidden md:block bg-gradient-to-t from-slate-950/90 via-slate-950/45 to-slate-950/20" />

        {/* Isi panel kiri (desktop saja) */}
        <div className="absolute inset-0 hidden md:flex flex-col justify-between p-10 text-white">
          <Link to="/" className="flex items-center gap-3 w-fit">
            <div
              className={`h-12 w-12 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0 ${
                logoUrl && logoIsPng ? "" : "bg-white/15"
              }`}
            >
              {logoUrl ? (
                <img src={logoUrl} alt="Logo" className="h-full w-full object-contain" />
              ) : (
                <Terminal size={18} />
              )}
            </div>
            <span className="text-base font-semibold">{appName}</span>
          </Link>

          <div className="max-w-md">
            <h2 className="text-3xl font-bold leading-tight">
              Penyelesaian sengketa konsumen yang mudah dan terpantau.
            </h2>
            <ul className="mt-8 space-y-4">
              {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                <li key={text} className="flex items-center gap-3 text-sm text-white/90">
                  <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white/15 backdrop-blur-sm">
                    <Icon size={18} />
                  </span>
                  {text}
                </li>
              ))}
            </ul>
          </div>

          <p className="text-xs text-white/60">
            © {new Date().getFullYear()} {appName}
          </p>
        </div>
      </div>

      {/* Di mobile transparan biar foto backdrop keliatan, solid cuma di desktop */}
      <div className="relative z-10 flex flex-1 items-center justify-center bg-transparent md:bg-canvas px-4 py-20 min-h-screen">
        {/* Baris atas: tombol kembali di kiri, ganti tema di kanan */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 py-4 md:px-8 md:py-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-white/90 hover:text-white md:text-muted md:hover:text-ink transition"
          >
            <ArrowLeft size={16} />
            Beranda
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
            className="p-2 rounded-lg text-white/90 hover:bg-white/15 md:text-muted md:hover:bg-subtle transition"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        {/* Form tetap dalam kotak putih padat di mobile, melebur transparan di desktop */}
        <div
          className={`relative w-full max-w-md bg-surface md:bg-transparent p-8 rounded-2xl shadow-2xl md:p-0 md:rounded-none md:shadow-none transition-all duration-700 ease-out delay-100 ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          {children}
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
