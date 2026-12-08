import React, { useState } from "react";
import { FileText, Activity, CalendarClock, Lock, User, Building2, ChevronDown, Users, LayoutGrid, CircleQuestionMark, Sparkles } from "lucide-react";
import PageShell from "../components/PageShell";
import PageHero from "../components/PageHero";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useInView } from "../../../shared/hooks/useInView";
import { fadeUp, slideFromLeft, slideFromRight, popIn, staggerDelay } from "../../../shared/utils/scrollReveal";

const SERVICES = [
  {
    icon: FileText,
    title: "Pengaduan Online",
    desc: "Ajukan pengaduan kapan saja tanpa perlu datang langsung ke kantor.",
    detail: "Cukup buat akun, isi formulir pengaduan, dan unggah bukti pendukung dari mana saja.",
  },
  {
    icon: Activity,
    title: "Pelacakan Status Real-time",
    desc: "Pantau setiap tahapan penanganan pengaduan Anda langsung dari akun.",
    detail: "Status pengaduan mulai dari verifikasi, proses penyelesaian, sampai putusan selalu terlihat jelas di akun Anda.",
  },
  {
    icon: CalendarClock,
    title: "Jadwal Sidang Jelas",
    desc: "Dapatkan informasi jadwal dan hasil sidang tanpa simpang siur.",
    detail: "Jadwal mediasi, konsiliasi, atau arbitrase diinformasikan langsung lewat akun begitu ditentukan.",
  },
  {
    icon: Lock,
    title: "Data Anda Aman",
    desc: "Seluruh data dan dokumen pengaduan Anda dijaga kerahasiaannya.",
    detail: "Data pribadi dan dokumen yang Anda unggah hanya bisa diakses oleh petugas yang berwenang menangani pengaduan Anda.",
  },
];

const AUDIENCES = [
  {
    icon: User,
    title: "Konsumen",
    desc: "Anda yang merasa dirugikan oleh pelaku usaha atas barang atau jasa yang dibeli atau digunakan bisa langsung mendaftar dan mengajukan pengaduan lewat platform ini, tanpa perlu didampingi kuasa hukum.",
  },
  {
    icon: Building2,
    title: "Pelaku Usaha",
    desc: "Anda yang menerima pengaduan dari konsumen bisa memantau kronologi, ikut proses mediasi/konsiliasi/arbitrase, dan melihat perkembangan penyelesaian sengketa langsung lewat akun.",
  },
];

const FAQS = [
  {
    q: "Apakah layanan ini berbayar?",
    a: "Tidak. Seluruh proses pengaduan dan penyelesaian sengketa konsumen tidak dipungut biaya apapun.",
  },
  {
    q: "Apakah saya harus datang langsung ke kantor?",
    a: "Tidak harus. Pengaduan bisa diajukan sepenuhnya online lewat akun Anda, mulai dari pendaftaran sampai pemantauan status.",
  },
  {
    q: "Berapa lama proses penyelesaiannya?",
    a: "Lamanya tergantung kompleksitas pengaduan dan jalur penyelesaian yang disepakati (mediasi, konsiliasi, atau arbitrase). Anda bisa memantau perkembangannya kapan saja lewat akun.",
  },
  {
    q: "Bagaimana kalau berkas saya kurang lengkap?",
    a: "Anda akan diberi tahu lewat akun untuk melengkapi berkas yang kurang sebelum proses diverifikasi lebih lanjut.",
  },
  {
    q: "Apakah hasil penyelesaiannya mengikat?",
    a: "Tergantung jalur yang dipilih. Hasil arbitrase bersifat final dan mengikat, sedangkan mediasi dan konsiliasi bergantung pada kesepakatan kedua pihak.",
  },
];

const FaqItem = ({ q, a }) => {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-gray-200 dark:border-line rounded-xl overflow-hidden bg-white dark:bg-surface">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 p-4 text-left"
      >
        <span className="font-semibold text-sm text-gray-900 dark:text-white">{q}</span>
        <ChevronDown
          size={18}
          className={`text-gray-400 dark:text-faint flex-shrink-0 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      <div className={`grid transition-all duration-200 ease-in-out ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
        <div className="overflow-hidden">
          <p className="px-4 pb-4 text-sm text-gray-500 dark:text-muted leading-relaxed">{a}</p>
        </div>
      </div>
    </div>
  );
};

const ServicesPage = () => {
  usePageTitle("Layanan");

  const [servicesRef, servicesInView] = useInView();
  const [audiencesRef, audiencesInView] = useInView();
  const [faqRef, faqInView] = useInView();

  return (
    <PageShell>
      <PageHero
        eyebrow="Layanan Kami"
        title="Semua yang Anda Butuhkan, Dalam Satu Platform"
        subtitle="Mulai dari pengajuan sampai pemantauan hasil, semua bisa dilakukan lewat satu akun."
        decorationIcon={Sparkles}
      />

      <section ref={servicesRef} className="relative overflow-hidden py-16 md:py-20">
        <LayoutGrid
          size={190}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -top-10 -left-10 text-blue-900/[0.1] dark:text-accent-ink/[0.12] -rotate-12"
        />
        <div
          className="pointer-events-none hidden md:block absolute bottom-6 right-10 w-24 h-24"
          style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
        />
        <div className="max-w-5xl mx-auto px-4 sm:px-6 grid sm:grid-cols-2 gap-6">
          {SERVICES.map(({ icon: Icon, title, desc, detail }, i) => (
            <div
              key={title}
              className={`p-6 bg-white dark:bg-surface rounded-2xl border border-gray-200 dark:border-line shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 ${popIn(servicesInView)}`}
              style={staggerDelay(servicesInView, i)}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-14 h-14 rounded-xl bg-blue-100 dark:bg-accent-soft text-blue-700 dark:text-accent-ink flex items-center justify-center flex-shrink-0">
                  <Icon size={26} />
                </div>
                <h3 className="font-bold text-gray-900 dark:text-white">{title}</h3>
              </div>
              <p className="mt-1.5 text-sm text-gray-500 dark:text-muted leading-relaxed">{desc}</p>
              <p className="mt-2 text-sm text-gray-400 dark:text-faint leading-relaxed border-t border-gray-100 dark:border-line pt-2">
                {detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section ref={audiencesRef} className="relative overflow-hidden py-16 md:py-20 bg-blue-50 dark:bg-surface/60">
        <Users
          size={190}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -bottom-10 -right-10 text-blue-900/[0.12] dark:text-accent-ink/[0.15] rotate-12"
        />
        <div
          className="pointer-events-none hidden md:block absolute top-6 left-6 w-24 h-24"
          style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
        />
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className={`max-w-2xl mx-auto text-center ${fadeUp(audiencesInView)}`}>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Untuk Siapa Layanan Ini</h2>
            <p className="mt-3 text-gray-500 dark:text-muted leading-relaxed">
              Platform ini melayani kedua pihak yang terlibat dalam sengketa konsumen.
            </p>
          </div>

          <div className="mt-12 grid sm:grid-cols-2 gap-5">
            {AUDIENCES.map(({ icon: Icon, title, desc }, i) => (
              <div
                key={title}
                className={`p-6 bg-white dark:bg-surface rounded-2xl border border-gray-200 dark:border-line shadow-sm ${i === 0 ? slideFromLeft(audiencesInView) : slideFromRight(audiencesInView)}`}
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-14 h-14 rounded-xl bg-blue-100 dark:bg-accent-soft text-blue-700 dark:text-accent-ink flex items-center justify-center flex-shrink-0">
                    <Icon size={26} />
                  </div>
                  <h3 className="font-bold text-gray-900 dark:text-white">{title}</h3>
                </div>
                <p className="mt-1.5 text-sm text-gray-500 dark:text-muted leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section ref={faqRef} className="relative overflow-hidden py-16 md:py-20">
        <CircleQuestionMark
          size={190}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -bottom-10 -right-10 text-blue-900/[0.1] dark:text-accent-ink/[0.12] rotate-12"
        />
        <div
          className="pointer-events-none hidden md:block absolute top-6 left-10 w-24 h-24"
          style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
        />
        <div className="max-w-3xl mx-auto px-4 sm:px-6">
          <div className={`text-center ${fadeUp(faqInView)}`}>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Pertanyaan Umum</h2>
            <p className="mt-3 text-gray-500 dark:text-muted leading-relaxed">
              Beberapa hal yang sering ditanyakan soal layanan kami.
            </p>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((faq, i) => (
              <div key={faq.q} className={fadeUp(faqInView)} style={staggerDelay(faqInView, i, 80)}>
                <FaqItem q={faq.q} a={faq.a} />
              </div>
            ))}
          </div>
        </div>
      </section>

    </PageShell>
  );
};

export default ServicesPage;
