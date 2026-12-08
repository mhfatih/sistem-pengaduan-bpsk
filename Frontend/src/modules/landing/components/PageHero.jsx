import React, { useEffect, useState } from "react";

// Banner judul kompak buat sub-halaman landing
const PageHero = ({ eyebrow, title, subtitle, decorationIcon: DecorationIcon }) => {
  const [mounted, setMounted] = useState(false);

  // Animasi intro, sama seperti Hero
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
    <section className="relative overflow-hidden bg-gradient-to-br from-blue-50 via-blue-50 to-blue-50 dark:from-surface/60 dark:via-surface/60 dark:to-surface/60 border-b border-gray-100 dark:border-line">
      {/* Dua hiasan di area atas section biar nggak numpuk sama hiasan section berikutnya */}
      {DecorationIcon && (
        <DecorationIcon
          size={190}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -top-10 -right-10 text-blue-900/[0.1] dark:text-accent-ink/[0.12] rotate-12"
        />
      )}
      <div
        className="pointer-events-none hidden md:block absolute top-6 left-10 w-24 h-24"
        style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-14 md:py-20 text-center">
        {eyebrow && (
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 dark:bg-accent-soft dark:text-accent-ink mb-5 transition-all duration-700 ease-out ${
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            {eyebrow}
          </span>
        )}
        <h1
          className={`text-3xl sm:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-white transition-all duration-700 ease-out delay-100 ${
            mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
          }`}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            className={`mt-4 text-base sm:text-lg text-gray-500 dark:text-muted leading-relaxed max-w-2xl mx-auto transition-all duration-700 ease-out delay-200 ${
              mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </section>
  );
};

export default PageHero;
