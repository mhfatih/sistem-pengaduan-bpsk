import { ShieldCheck } from "lucide-react";
import PageShell from "../components/PageShell";
import PageHero from "../components/PageHero";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";
import { usePageTitle } from "../../../shared/hooks/usePageTitle";

const UPDATED_AT = "27 November 2026";

const SECTIONS = [
  {
    title: "Data yang kami kumpulkan",
    points: [
      "Data akun: nama, email, dan password (disimpan dalam bentuk hash, bukan teks asli).",
      "Bila Anda masuk dengan Google: nama, alamat email, dan status verifikasi email dari akun Google Anda. Kami tidak menerima password Google dan tidak mengakses Gmail, Drive, Kalender, maupun kontak Anda.",
      "Data profil yang Anda isi sendiri, seperti NIK, usia, jenis kelamin, nomor telepon, alamat, dan foto profil.",
      "Data pengaduan: identitas pelapor dan terlapor, uraian kejadian, tuntutan, serta berkas yang diunggah (KTP, nota atau bukti pembelian, dan bukti pendukung).",
      "Pertanyaan yang Anda kirim ke chatbot beserta jawabannya. Bila Anda sedang masuk, pertanyaan tersebut terhubung dengan akun Anda.",
      "Jumlah kunjungan harian situs dalam bentuk angka.",
    ],
  },
  {
    title: "Penggunaan data",
    points: [
      "Membuat dan mengamankan akun Anda.",
      "Memeriksa, memverifikasi, menjadwalkan sidang, dan menyelesaikan pengaduan.",
      "Mengirim email terkait akun dan pengaduan, seperti kode OTP, status pengaduan, dan jadwal sidang.",
      "Menjawab pertanyaan melalui chatbot dan memperbaiki informasi yang disediakannya.",
    ],
  },
  {
    title: "Pihak yang dapat mengakses data",
    points: [
      "Petugas BPSK yang berwenang, sesuai peran dan wilayah kerjanya.",
      "Para pihak dalam perkara menerima informasi yang diperlukan untuk persidangan, seperti jadwal sidang.",
      "Penyedia layanan teknis yang menjalankan sistem, misalnya layanan penyimpanan berkas, pengiriman email, server, dan model bahasa Google Gemini yang memproses pertanyaan chatbot. Nama Anda dan ringkasan status pengaduan dapat ikut diproses bila Anda menanyakan pengaduan milik Anda lewat chatbot.",
      "Kami tidak menjual data pribadi dan tidak memakainya untuk iklan.",
    ],
  },
  {
    title: "Penyimpanan dan keamanan",
    points: [
      "Berkas pengaduan disimpan dengan akses terbatas dan hanya dibuka melalui sistem oleh pengguna yang berhak.",
      "Sesi masuk memakai cookie yang diperlukan agar Anda tetap masuk; pilihan tema tampilan disimpan di peramban Anda.",
      "Draf pengaduan yang tidak diubah lebih dari 30 hari dihapus otomatis, dan log pertanyaan chatbot disimpan selama 90 hari. Data lainnya disimpan selama diperlukan untuk layanan dan administrasi perkara.",
      "Chatbot tidak memerlukan data pribadi. Hindari menuliskan NIK, password, atau data sensitif lain di dalam percakapan.",
    ],
  },
  {
    title: "Hak Anda",
    points: [
      "Melihat dan memperbarui data profil melalui menu Profil.",
      "Mencabut pengaduan yang masih berjalan melalui halaman pengaduan.",
      "Meminta perbaikan atau penghapusan data akun dengan menghubungi kami. Data perkara yang wajib disimpan untuk keperluan administrasi tetap dipertahankan.",
      "Mencabut akses aplikasi ini dari akun Google Anda kapan saja melalui pengaturan keamanan akun Google.",
    ],
  },
];

const PrivacyPage = () => {
  const { config } = useAppConfig();
  const orgName = config?.name || "BPSK Banten";
  usePageTitle("Kebijakan Privasi");

  return (
    <PageShell>
      <PageHero
        eyebrow="Kebijakan Privasi"
        title="Bagaimana data Anda dikelola"
        subtitle={`Penjelasan tentang data yang dikumpulkan sistem pengaduan konsumen ${orgName}, kegunaannya, dan hak Anda atas data tersebut.`}
        decorationIcon={ShieldCheck}
      />

      <section className="py-12 md:py-16">
        <div className="mx-auto max-w-3xl space-y-10 px-4 sm:px-6">
          <p className="text-xs text-gray-400 dark:text-muted">Terakhir diperbarui: {UPDATED_AT}</p>

          {SECTIONS.map((section) => (
            <div key={section.title}>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">{section.title}</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-gray-600 dark:text-muted">
                {section.points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </div>
          ))}

          <div>
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Hubungi kami</h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-muted">
              Pertanyaan atau permintaan terkait data pribadi dapat disampaikan ke {orgName}
              {config?.contact_email ? (
                <>
                  {" "}melalui email{" "}
                  <a href={`mailto:${config.contact_email}`} className="font-medium text-accent-ink hover:underline">
                    {config.contact_email}
                  </a>
                </>
              ) : null}
              {config?.contact_phone ? ` atau telepon ${config.contact_phone}` : ""}. Bila kebijakan ini berubah, versi terbaru ditampilkan di halaman ini.
            </p>
          </div>
        </div>
      </section>
    </PageShell>
  );
};

export default PrivacyPage;
