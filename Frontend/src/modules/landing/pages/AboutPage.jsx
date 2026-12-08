import React, { useEffect, useState } from "react";
import { Scale, ShieldCheck, Clock3, MapPin, Home, Phone, Mail, BookOpen, Landmark, Building2, Gavel } from "lucide-react";
import PageShell from "../components/PageShell";
import PageHero from "../components/PageHero";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";
import { useInView } from "../../../shared/hooks/useInView";
import { toMapEmbedUrl } from "../../../shared/utils/mapEmbed";
import { getAllPublic } from "../../workArea/api";
import { fadeUp, slideFromLeft, slideFromRight, popIn, staggerDelay } from "../../../shared/utils/scrollReveal";

const VALUES = [
  { icon: Scale, title: "Independen & Adil", desc: "Majelis memutus berdasarkan bukti, bukan berpihak ke salah satu sisi." },
  { icon: ShieldCheck, title: "Tanpa Biaya", desc: "Layanan penyelesaian sengketa konsumen tidak dipungut biaya apapun." },
  { icon: Clock3, title: "Cepat & Terpantau", desc: "Setiap tahapan pengaduan bisa dipantau langsung lewat akun Anda." },
];

const AboutPage = () => {
  const { config } = useAppConfig();
  const orgName = config?.name || "BPSK";
  usePageTitle("Tentang Kami");

  // Lokasi kantor diambil dari data Wilayah Kerja yang sama dengan dashboard
  const [offices, setOffices] = useState([]);

  const [lawRef, lawInView] = useInView();
  const [valuesRef, valuesInView] = useInView();
  const [officesRef, officesInView] = useInView();

  useEffect(() => {
    getAllPublic()
      .then((res) => setOffices(res?.data || []))
      .catch((err) => console.error("Gagal memuat data wilayah kerja:", err));
  }, []);

  return (
    <PageShell>
      <PageHero
        eyebrow="Tentang Kami"
        title={`Mengenal ${orgName}`}
        subtitle="Lembaga yang berwenang menyelesaikan sengketa antara konsumen dan pelaku usaha di luar jalur pengadilan, sebagaimana diamanatkan Undang-Undang Perlindungan Konsumen."
        decorationIcon={Gavel}
      />

      {/* Dasar hukum & siapa yang bisa mengadu */}
      <section ref={lawRef} className="relative overflow-hidden py-16 md:py-20">
        <Landmark
          size={190}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -top-10 -right-10 text-blue-900/[0.1] dark:text-accent-ink/[0.12] rotate-12"
        />
        <div
          className="pointer-events-none hidden md:block absolute bottom-6 left-10 w-24 h-24"
          style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
        />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 grid md:grid-cols-2 gap-10">
          <div className={slideFromLeft(lawInView)}>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Dasar Hukum</h2>
            <p className="mt-3 text-sm text-gray-500 dark:text-muted leading-relaxed">
              Dibentuk berdasarkan amanat Undang-Undang Nomor 8 Tahun 1999 tentang Perlindungan Konsumen,
              yang mengatur hak konsumen untuk mendapatkan penyelesaian sengketa secara patut atas kerugian
              akibat penggunaan barang atau jasa yang tidak sesuai.
            </p>
          </div>
          <div className={slideFromRight(lawInView)}>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Siapa yang Bisa Mengadu</h2>
            <p className="mt-3 text-sm text-gray-500 dark:text-muted leading-relaxed">
              Setiap konsumen, perorangan maupun kelompok, yang dirugikan oleh pelaku usaha atas barang
              atau jasa yang dibeli atau digunakan bisa mengajukan pengaduan, tanpa perlu didampingi kuasa hukum.
            </p>
          </div>
        </div>
      </section>

      <section ref={valuesRef} className="relative overflow-hidden py-16 md:py-20 bg-blue-50 dark:bg-surface/60">
        <BookOpen
          size={190}
          strokeWidth={1.5}
          className="pointer-events-none hidden md:block absolute -bottom-10 -right-10 text-blue-900/[0.12] dark:text-accent-ink/[0.15] rotate-12"
        />
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className={`max-w-2xl mx-auto text-center ${fadeUp(valuesInView)}`}>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Nilai yang Kami Pegang</h2>
          </div>
          <div className="mt-12 grid sm:grid-cols-3 gap-5">
            {VALUES.map(({ icon: Icon, title, desc }, i) => (
              <div
                key={title}
                className={`flex flex-col items-center text-center p-6 ${popIn(valuesInView)}`}
                style={staggerDelay(valuesInView, i)}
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

      {/* Lokasi kantor per wilayah kerja -- data live dari dashboard (WorkArea) */}
      {offices.length > 0 && (
        <section ref={officesRef} className="relative overflow-hidden py-16 md:py-20 bg-white dark:bg-canvas">
          <Building2
            size={190}
            strokeWidth={1.5}
            className="pointer-events-none hidden md:block absolute -bottom-10 -left-10 text-blue-900/[0.1] dark:text-accent-ink/[0.12] -rotate-12"
          />
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className={`max-w-2xl mx-auto text-center ${fadeUp(officesInView)}`}>
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white">Lokasi Kantor</h2>
              <p className="mt-3 text-gray-500 dark:text-muted leading-relaxed">
                Kami memiliki beberapa Wilayah Kerja Provinsi (WKP) yang membagi cakupan layanan di seluruh Provinsi Banten.
              </p>
            </div>

            <div className="mt-12 grid sm:grid-cols-2 gap-5">
              {offices.map((office, i) => {
                const mapSrc = toMapEmbedUrl(office.location);
                const isLocationUrl = /^https?:\/\//i.test(office.location?.trim() || "");

                return (
                  <div
                    key={office.id}
                    className={`p-6 bg-white dark:bg-surface rounded-2xl border border-gray-200 dark:border-line shadow-sm ${fadeUp(officesInView)}`}
                    style={staggerDelay(officesInView, i)}
                  >
                    <div className="flex items-center gap-3 mb-3">
                      <div className="w-14 h-14 rounded-xl bg-blue-100 dark:bg-accent-soft text-blue-700 dark:text-accent-ink flex items-center justify-center flex-shrink-0">
                        <MapPin size={26} />
                      </div>
                      <h3 className="font-bold text-gray-900 dark:text-white">{office.name}</h3>
                    </div>
                    {office.description && (
                      <p className="mt-1.5 text-sm text-gray-500 dark:text-muted leading-relaxed">
                        {office.description}
                      </p>
                    )}
                    {office.location && !isLocationUrl && (
                      <p className="mt-1.5 text-sm text-gray-500 dark:text-muted leading-relaxed">{office.location}</p>
                    )}

                    {/* Kontak kantor dari data Wilayah Kerja */}
                    {(office.address || office.phone || office.email) && (
                      <div className="mt-3 pt-3 border-t border-gray-100 dark:border-line space-y-1.5 text-sm text-gray-600 dark:text-ink">
                        {office.address && (
                          <div className="flex items-start gap-2">
                            <Home size={14} className="mt-0.5 text-gray-400 dark:text-faint flex-shrink-0" />
                            <span>
                              {office.address}
                              {office.postal_code ? `, ${office.postal_code}` : ""}
                            </span>
                          </div>
                        )}
                        {office.phone && (
                          <div className="flex items-center gap-2">
                            <Phone size={14} className="text-gray-400 dark:text-faint flex-shrink-0" />
                            <span>{office.phone}</span>
                          </div>
                        )}
                        {office.email && (
                          <div className="flex items-center gap-2">
                            <Mail size={14} className="text-gray-400 dark:text-faint flex-shrink-0" />
                            <span>{office.email}</span>
                          </div>
                        )}
                      </div>
                    )}

                    {mapSrc && (
                      <div className="mt-4 rounded-xl overflow-hidden border border-gray-200 dark:border-line">
                        <iframe
                          title={office.name}
                          src={mapSrc}
                          className="w-full h-48"
                          loading="lazy"
                          referrerPolicy="no-referrer-when-downgrade"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

    </PageShell>
  );
};

export default AboutPage;
