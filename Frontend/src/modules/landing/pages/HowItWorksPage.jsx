import React from "react";
import { UserPlus, FileCheck2, Scale, BadgeCheck, FileText, IdCard, Receipt, MessageSquareText, Handshake, Users, Gavel, Route, ListChecks, ClipboardList, Compass } from "lucide-react";
import PageShell from "../components/PageShell";
import PageHero from "../components/PageHero";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useInView } from "../../../shared/hooks/useInView";
import { fadeUp, slideFromLeft, popIn, staggerDelay } from "../../../shared/utils/scrollReveal";

const STEPS = [
  {
    icon: UserPlus,
    title: "Daftar & Ajukan Pengaduan",
    desc: "Buat akun, lalu isi formulir pengaduan lengkap dengan data diri, kronologi kejadian, dan bukti pendukung.",
    detail: "Semakin lengkap kronologi dan bukti yang dilampirkan, semakin cepat proses verifikasi berjalan.",
  },
  {
    icon: FileCheck2,
    title: "Verifikasi Berkas",
    desc: "Petugas memeriksa kelengkapan berkas pengaduan Anda sebelum diproses lebih lanjut.",
    detail: "Kalau ada berkas yang kurang, Anda akan diminta melengkapinya terlebih dahulu.",
  },
  {
    icon: Scale,
    title: "Proses Penyelesaian",
    desc: "Sengketa ditangani lewat mediasi, konsiliasi, atau arbitrase sesuai kesepakatan kedua pihak.",
    detail: "Jadwal sidang atau pertemuan akan diinformasikan lewat akun Anda begitu ditentukan.",
  },
  {
    icon: BadgeCheck,
    title: "Putusan & Selesai",
    desc: "Hasil penyelesaian dicatat dan status pengaduan Anda dapat dipantau hingga tuntas.",
    detail: "Anda akan menerima catatan hasil akhir penyelesaian sengketa lewat akun Anda.",
  },
];

const PILLARS = [
  {
    icon: Handshake,
    title: "Mediasi",
    desc: "Mempertemukan konsumen dan pelaku usaha untuk mencapai kesepakatan damai dengan bantuan mediator netral. Kedua pihak sendiri yang merumuskan solusinya.",
  },
  {
    icon: Users,
    title: "Konsiliasi",
    desc: "Majelis membantu kedua pihak merumuskan solusi terbaik tanpa memutus siapa yang benar atau salah, sifatnya lebih aktif membantu dibanding mediasi.",
  },
  {
    icon: Gavel,
    title: "Arbitrase",
    desc: "Majelis memutus sengketa secara final dan mengikat berdasarkan bukti dan keterangan kedua pihak, dipilih kalau kedua pihak sepakat menyerahkan keputusan ke majelis.",
  },
];

const DOCUMENTS = [
  { icon: IdCard, label: "KTP / identitas diri pelapor" },
  { icon: Receipt, label: "Bukti transaksi (nota, kwitansi, atau bukti pembayaran lain)" },
  { icon: MessageSquareText, label: "Kronologi kejadian secara lengkap dan jelas" },
  { icon: FileText, label: "Dokumen atau foto pendukung lain (jika ada)" },
];

const HowItWorksPage = () => {
  usePageTitle("Cara Kerja");

  const [stepsRef, stepsInView] = useInView();
  const [pillarsRef, pillarsInView] = useInView();
  const [docsRef, docsInView] = useInView();

  return (
    <PageShell>
      <PageHero
        eyebrow="Cara Kerja"
        title="Dari Pengaduan Masuk Sampai Sengketa Tuntas"
        subtitle="Empat langkah sederhana yang bisa Anda pantau setiap tahapannya langsung dari akun Anda."
        decorationIcon={Compass}
      />

      <section ref={stepsRef} className="relative overflow-hidden py-16 md:py-20">
        <ListChecks
          size={190}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -top-10 -right-10 text-blue-900/[0.1] dark:text-accent-ink/[0.12] rotate-12"
        />
        <div
          className="pointer-events-none hidden md:block absolute bottom-6 left-10 w-24 h-24"
          style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
        />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          {STEPS.map(({ icon: Icon, title, desc, detail }, i) => (
            <div
              key={title}
              className={`flex gap-5 ${slideFromLeft(stepsInView)}`}
              style={staggerDelay(stepsInView, i, 150)}
            >
              <div className="flex flex-col items-center">
                <div className="w-16 h-16 rounded-full bg-white dark:bg-canvas border-2 border-blue-600 dark:border-accent text-blue-700 dark:text-accent-ink flex items-center justify-center font-bold shadow-sm flex-shrink-0">
                  <Icon size={28} />
                </div>
                {i < STEPS.length - 1 && <div className="w-px flex-1 bg-gray-200 dark:bg-subtle mt-2" />}
              </div>
              <div className="pb-8">
                <span className="text-xs font-bold tracking-wider text-blue-600 dark:text-accent-ink">
                  LANGKAH {i + 1}
                </span>
                <h3 className="mt-1 text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
                <p className="mt-1.5 text-sm text-gray-500 dark:text-muted leading-relaxed">{desc}</p>
                <p className="mt-1.5 text-sm text-gray-400 dark:text-faint leading-relaxed italic">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Jalur penyelesaian, dipindah dari Tentang Kami biar nyambung sama Langkah 3 */}
      <section ref={pillarsRef} className="relative overflow-hidden py-16 md:py-20 bg-blue-50 dark:bg-surface/60">
        <Route
          size={190}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -bottom-10 -left-10 text-blue-900/[0.12] dark:text-accent-ink/[0.15] -rotate-12"
        />
        <div
          className="pointer-events-none hidden md:block absolute top-6 right-6 w-24 h-24"
          style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
        />
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className={`max-w-2xl mx-auto text-center ${fadeUp(pillarsInView)}`}>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Jalur Penyelesaian Sengketa</h2>
            <p className="mt-3 text-gray-500 dark:text-muted leading-relaxed">
              Penyelesaian di Langkah 3 dilakukan lewat salah satu dari tiga jalur berikut, sesuai kesepakatan kedua pihak.
            </p>
          </div>

          <div className="mt-12 grid sm:grid-cols-3 gap-5">
            {PILLARS.map(({ icon: Icon, title, desc }, i) => (
              <div
                key={title}
                className={`p-6 bg-white dark:bg-surface rounded-2xl border border-gray-200 dark:border-line shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 ${popIn(pillarsInView)}`}
                style={staggerDelay(pillarsInView, i)}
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

      <section ref={docsRef} className="relative overflow-hidden py-16 md:py-20">
        <ClipboardList
          size={190}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -top-10 -right-10 text-blue-900/[0.1] dark:text-accent-ink/[0.12] rotate-12"
        />
        <div
          className="pointer-events-none hidden md:block absolute bottom-6 left-10 w-24 h-24"
          style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
        />
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <div className={`text-center ${fadeUp(docsInView)}`}>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Dokumen yang Perlu Disiapkan</h2>
            <p className="mt-3 text-gray-500 dark:text-muted leading-relaxed">
              Siapkan dokumen berikut sebelum mengajukan pengaduan agar prosesnya lebih cepat.
            </p>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 gap-4">
            {DOCUMENTS.map(({ icon: Icon, label }, i) => (
              <div
                key={label}
                className={`flex items-center gap-3 p-4 bg-white dark:bg-surface rounded-xl border border-gray-200 dark:border-line ${fadeUp(docsInView)}`}
                style={staggerDelay(docsInView, i)}
              >
                <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-accent-soft text-blue-700 dark:text-accent-ink flex items-center justify-center flex-shrink-0">
                  <Icon size={16} />
                </div>
                <span className="text-sm font-medium text-gray-700 dark:text-ink">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

    </PageShell>
  );
};

export default HowItWorksPage;
