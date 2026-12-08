import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X, Sun, Moon, Terminal } from "lucide-react";
import { useTheme } from "../../../shared/hooks/useTheme";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";

const NAV_LINKS = [
  { label: "Beranda", to: "/" },
  { label: "Tentang", to: "/tentang" },
  { label: "Cara Kerja", to: "/cara-kerja" },
  { label: "Layanan", to: "/layanan" },
];

const Navbar = () => {
  const { theme, toggleTheme } = useTheme();
  const { config, logoUrl, logoIsPng } = useAppConfig();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-white/90 dark:bg-canvas/90 backdrop-blur-md border-b border-gray-200/80 dark:border-line">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5 min-w-0">
          <div className={`w-14 h-14 rounded-lg flex items-center justify-center text-white overflow-hidden flex-shrink-0 ${logoUrl && logoIsPng ? "" : "bg-slate-900 dark:bg-white/10"}`}>
            {logoUrl ? (
              <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
            ) : (
              <Terminal size={18} />
            )}
          </div>
          <span className="font-bold text-gray-900 dark:text-white truncate">
            {config?.name || "BPSK Banten"}
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="px-3.5 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 dark:text-ink dark:hover:text-white rounded-lg hover:bg-gray-100 dark:hover:bg-subtle transition"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          <button
            onClick={toggleTheme}
            title={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
            className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-subtle text-gray-500 hover:text-gray-900 dark:text-muted dark:hover:text-white transition"
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link
            to="/login"
            className="px-4 py-2 text-sm font-semibold text-gray-700 dark:text-ink hover:bg-gray-100 dark:hover:bg-subtle rounded-lg transition"
          >
            Masuk
          </Link>
          <Link
            to="/register"
            className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-slate-700 to-slate-900 hover:from-slate-600 hover:to-slate-800 dark:bg-none dark:bg-accent dark:hover:bg-accent-hover dark:text-on-accent rounded-lg shadow-sm hover:shadow transition-all duration-200"
          >
            Ajukan Pengaduan
          </Link>
        </div>

        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="md:hidden p-2 rounded-lg text-gray-600 dark:text-ink hover:bg-gray-100 dark:hover:bg-subtle transition"
        >
          {mobileOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-gray-200 dark:border-line bg-white dark:bg-canvas px-4 py-4 space-y-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 text-sm font-medium text-gray-700 dark:text-ink rounded-lg hover:bg-gray-100 dark:hover:bg-subtle transition"
            >
              {link.label}
            </Link>
          ))}
          <div className="flex items-center gap-2 pt-2">
            <Link
              to="/login"
              className="flex-1 text-center px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-ink border border-gray-300 dark:border-line rounded-lg hover:bg-gray-50 dark:hover:bg-subtle transition"
            >
              Masuk
            </Link>
            <Link
              to="/register"
              className="flex-1 text-center px-4 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-slate-700 to-slate-900 dark:bg-none dark:bg-accent dark:text-on-accent rounded-lg shadow-sm transition"
            >
              Ajukan Pengaduan
            </Link>
          </div>
          <button
            onClick={toggleTheme}
            className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-gray-600 dark:text-ink rounded-lg hover:bg-gray-100 dark:hover:bg-subtle transition w-full"
          >
            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
            {theme === "dark" ? "Mode Terang" : "Mode Gelap"}
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
