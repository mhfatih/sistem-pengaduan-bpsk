import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Gavel } from "lucide-react";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";
import { useInView } from "../../../shared/hooks/useInView";

const ClosingCta = () => {
  const { config } = useAppConfig();
  const [ref, inView] = useInView();

  return (
    <section ref={ref} className="relative overflow-hidden py-16 md:py-20 bg-white dark:bg-canvas">
      <Gavel
        size={190}
        strokeWidth={1.5}
        className="pointer-events-none hidden md:block absolute -bottom-8 -right-8 text-blue-900/[0.1] dark:text-accent-ink/[0.12] rotate-12"
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div
          className={`relative rounded-3xl bg-gradient-to-br from-slate-800 to-slate-950 dark:from-accent-soft dark:to-surface dark:border dark:border-line px-6 py-12 sm:px-14 sm:py-16 text-center shadow-xl transition-all duration-500 ease-out ${
            inView ? "opacity-100 scale-100" : "opacity-0 scale-90"
          }`}
        >
          <h2 className="relative text-2xl sm:text-3xl font-bold text-white">
            Hak Anda Sebagai Konsumen Layak Diperjuangkan
          </h2>
          <p className="relative mt-3 text-slate-300 max-w-xl mx-auto leading-relaxed">
            Jangan ragu mengajukan pengaduan. Tim {config?.name || "kami"} siap membantu Anda
            mendapatkan penyelesaian yang adil.
          </p>
          <div className="relative mt-8 flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              to="/register"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-white text-slate-900 text-sm font-semibold rounded-xl shadow-sm hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
            >
              Ajukan Pengaduan Sekarang
              <ArrowRight size={16} />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 border border-white/20 text-white text-sm font-semibold rounded-xl hover:bg-white/10 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200"
            >
              Masuk ke Akun
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ClosingCta;
