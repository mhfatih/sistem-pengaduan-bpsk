import React from "react";
import { Link, Navigate } from "react-router-dom";
import { Handshake, Route, LayoutGrid, ArrowRight, ShieldCheck, Scale, Activity, Landmark } from "lucide-react";
import PageShell from "../components/PageShell";
import Hero from "../components/Hero";
import ClosingCta from "../components/ClosingCta";
import { useAuth } from "../../../shared/hooks/useAuth";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useInView } from "../../../shared/hooks/useInView";

// Variasi animasi muncul saat di-scroll, beda per section
const fadeUp = (inView) => `transition-all duration-700 ease-out ${inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}`;
const popIn = (inView) => `transition-all duration-500 ease-out ${inView ? "opacity-100 scale-100" : "opacity-0 scale-90"}`;

const WHY_US = [
  {
    icon: ShieldCheck,
    title: "Tanpa Biaya",
    desc: "Seluruh proses pengaduan sampai penyelesaian sengketa tidak dipungut biaya apapun.",
  },
  {
    icon: Scale,
    title: "Berimbang & Transparan",
    desc: "Majelis memutus berdasarkan bukti dan keterangan kedua pihak, bukan berpihak ke salah satu sisi.",
  },
  {
    icon: Activity,
    title: "Bisa Dipantau Real-time",
    desc: "Setiap tahapan penanganan pengaduan bisa Anda pantau langsung lewat akun, tanpa perlu bolak-balik ke kantor.",
  },
  {
    icon: Landmark,
    title: "Diakui Undang-Undang",
    desc: "Dibentuk berdasarkan amanat Undang-Undang Nomor 8 Tahun 1999 tentang Perlindungan Konsumen.",
  },
];

const TEASERS = [
  {
    icon: Handshake,
    title: "Tentang Kami",
    desc: "Kenali lembaga dan tiga jalur penyelesaian sengketa yang kami tawarkan.",
    to: "/tentang",
  },
  {
    icon: Route,
    title: "Cara Kerja",
    desc: "Lihat tahapan lengkap dari pengaduan masuk sampai sengketa tuntas.",
    to: "/cara-kerja",
  },
  {
    icon: LayoutGrid,
    title: "Layanan Kami",
    desc: "Pengaduan online, pelacakan status, sampai jadwal sidang dalam satu akun.",
    to: "/layanan",
  },
];

const LandingPage = () => {
  const { loading, isAuth } = useAuth();
  usePageTitle();

  const [whyUsRef, whyUsInView] = useInView();
  const [teasersRef, teasersInView] = useInView();

  // "/" khusus tamu, yang sudah login langsung dialihkan ke dashboard
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-white dark:bg-canvas">
        <div className="p-6 text-center text-gray-600 dark:text-muted text-sm animate-pulse font-medium tracking-wide">
          Memuat halaman...
        </div>
      </div>
    );
  }

  if (isAuth) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <PageShell>
      <Hero />

      <section
        ref={whyUsRef}
        className="relative overflow-hidden py-16 md:py-20 bg-blue-50 dark:bg-surface/60"
      >
        <Scale
          size={220}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -bottom-10 -left-10 text-blue-900/[0.15] dark:text-accent-ink/[0.2] -rotate-12"
        />
        <Landmark
          size={170}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -top-8 -right-8 text-blue-900/[0.15] dark:text-accent-ink/[0.2] rotate-12"
        />
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className={`max-w-2xl mx-auto text-center ${fadeUp(whyUsInView)}`}>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Kenapa Pilih Kami</h2>
          </div>
          <div className="mt-12 grid sm:grid-cols-2 md:grid-cols-4 gap-5">
            {WHY_US.map(({ icon: Icon, title, desc }, i) => (
              <div
                key={title}
                className={`flex flex-col items-center text-center p-6 ${popIn(whyUsInView)}`}
                style={{ transitionDelay: whyUsInView ? `${i * 100}ms` : "0ms" }}
              >
                <div className="w-16 h-16 rounded-xl bg-blue-100 dark:bg-accent-soft text-blue-700 dark:text-accent-ink flex items-center justify-center mb-4">
                  <Icon size={30} />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white">{title}</h3>
                <p className="mt-1.5 text-sm text-gray-500 dark:text-muted leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        id="tentang"
        ref={teasersRef}
        className="relative overflow-hidden py-16 md:py-24"
      >
        <Handshake
          size={200}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -top-10 -right-10 text-blue-900/[0.12] dark:text-accent-ink/[0.15] rotate-12"
        />
        <div
          className="pointer-events-none hidden md:block absolute bottom-6 left-6 w-24 h-24"
          style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
        />
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className={`max-w-2xl mx-auto text-center ${fadeUp(teasersInView)}`}>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Selengkapnya Tentang Kami</h2>
            <p className="mt-3 text-gray-500 dark:text-muted leading-relaxed">
              Pelajari lebih lanjut soal lembaga kami, cara kami bekerja, dan layanan yang tersedia.
            </p>
          </div>

          <div className="mt-12 grid sm:grid-cols-3 gap-5">
            {TEASERS.map(({ icon: Icon, title, desc, to }, i) => (
              <div
                key={to}
                className={fadeUp(teasersInView)}
                style={{ transitionDelay: teasersInView ? `${i * 120}ms` : "0ms" }}
              >
              <Link
                to={to}
                className="group block h-full p-6 bg-white dark:bg-surface rounded-2xl border border-gray-200 dark:border-line shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-14 h-14 rounded-xl bg-blue-100 dark:bg-accent-soft text-blue-700 dark:text-accent-ink flex items-center justify-center flex-shrink-0">
                    <Icon size={26} />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-white">{title}</h3>
                </div>
                <p className="mt-1.5 text-sm text-gray-500 dark:text-muted leading-relaxed">{desc}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-blue-700 dark:text-accent-ink group-hover:gap-1.5 transition-all">
                  Selengkapnya <ArrowRight size={14} />
                </span>
              </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <ClosingCta />
    </PageShell>
  );
};

export default LandingPage;
