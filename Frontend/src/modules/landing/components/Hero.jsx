import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ShieldCheck, Scale, Clock3, Lock, Landmark } from "lucide-react";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";
import { API_BASE_URL } from "../../../shared/apiClient";

const TRUST_POINTS = [
  { icon: ShieldCheck, label: "Tanpa Biaya" },
  { icon: Scale, label: "Berimbang & Transparan" },
  { icon: Clock3, label: "Proses Terpantau" },
  { icon: Lock, label: "Data Terlindungi" },
];

const Hero = () => {
  const { config } = useAppConfig();
  const [mounted, setMounted] = useState(false);

  // Animasi intro: konten mulai transparan dan bergeser sedikit, delay di-stagger per elemen
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    // Fallback kalau rAF nyangkut karena tab di-background
    const fallback = setTimeout(() => setMounted(true), 500);
    return () => {
      cancelAnimationFrame(id);
      clearTimeout(fallback);
    };
  }, []);

  return (
    <section id="beranda" className="relative overflow-hidden bg-white dark:bg-canvas">
      {/* Dekorasi latar -- ngisi ruang kosong tanpa ganti tema warna */}
      <div
        className="pointer-events-none hidden md:block absolute top-10 right-8 w-28 h-28 opacity-100 dark:opacity-90"
        style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
      />
      <ShieldCheck
        size={200}
        strokeWidth={1.5}
        className="pointer-events-none hidden md:block absolute -bottom-12 -left-12 text-blue-900/[0.12] dark:text-accent-ink/[0.15] rotate-12"
      />
      <div className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-14 md:pt-14 md:pb-20 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-accent-soft dark:text-accent-ink mb-4 transition-all duration-700 ease-out ${
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            Badan Penyelesaian Sengketa Konsumen
          </span>
          <h1
            className={`text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white leading-[1.15] transition-all duration-700 ease-out delay-100 ${
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            Sengketa Konsumen Anda,{" "}
            <span className="bg-gradient-to-r from-slate-700 to-blue-700 dark:from-ink dark:to-accent-ink bg-clip-text text-transparent">
              Kami Bantu Selesaikan
            </span>
          </h1>
          <p
            className={`mt-4 text-base sm:text-lg text-gray-500 dark:text-muted leading-relaxed max-w-lg transition-all duration-700 ease-out delay-200 ${
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            {config?.name || "BPSK"} membantu menyelesaikan sengketa antara konsumen dan pelaku usaha
            melalui mediasi, konsiliasi, dan arbitrase yang cepat, adil, dan tanpa biaya.
          </p>

          <div
            className={`mt-6 flex flex-col sm:flex-row gap-3 transition-all duration-700 ease-out delay-300 ${
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-gradient-to-r from-slate-700 to-slate-900 hover:from-slate-600 hover:to-slate-800 dark:bg-none dark:bg-accent dark:hover:bg-accent-hover dark:text-on-accent text-white text-sm font-semibold rounded-xl shadow-sm hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
            >
              Ajukan Pengaduan
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-gray-300 dark:border-line text-gray-700 dark:text-ink text-sm font-semibold rounded-xl hover:bg-gray-50 dark:hover:bg-subtle hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
            >
              Lacak Status Pengaduan
            </Link>
          </div>

          <div
            className={`mt-7 flex flex-wrap gap-3 transition-all duration-700 ease-out delay-[400ms] ${
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            {TRUST_POINTS.map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 dark:bg-surface border border-blue-100 dark:border-line text-sm font-medium text-gray-600 dark:text-ink"
              >
                <Icon size={15} className="text-blue-600 dark:text-accent-ink" />
                {label}
              </div>
            ))}
          </div>
        </div>

        <div
          className={`relative transition-all duration-700 ease-out delay-150 ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
          }`}
        >
          {/* Bayangan doang -- hitam di mode terang, biru di mode gelap */}
          <div className="relative rounded-2xl overflow-hidden shadow-xl shadow-black/30 dark:shadow-blue-900/50 border border-gray-200/60 dark:border-line aspect-[4/3] bg-gray-900">
            <img
              src={`${API_BASE_URL}/config/file/auth_picture_file`}
              alt={config?.name || "BPSK"}
              className="w-full h-full object-cover dark:brightness-75 dark:saturate-150"
            />
            <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
          </div>

          {/* Kartu fakta mengambang -- info nyata, bukan angka karangan */}
          <div className="absolute -bottom-5 left-4 sm:left-6 flex items-center gap-3 bg-white dark:bg-surface rounded-xl shadow-lg border border-gray-100 dark:border-line pl-3 pr-4 py-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-accent-soft text-blue-700 dark:text-accent-ink flex items-center justify-center flex-shrink-0">
              <Landmark size={17} />
            </div>
            <div className="text-xs leading-tight">
              <p className="font-bold text-gray-900 dark:text-white">Dasar Hukum Resmi</p>
              <p className="text-gray-500 dark:text-muted">UU No. 8 Tahun 1999</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
