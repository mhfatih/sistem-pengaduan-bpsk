// Langkah panduan Beranda, pakai atribut data-tour. probe = bagian dashboard yang harus sudah tampil sebelum panduan dibuka otomatis

const sidebar = (href) => `[data-tour="sidebar"] a[href="${href}"]`;

const account = {
  target: '[data-tour="account"]',
  title: "Akun dan tampilan",
  text: "Dari sini Anda bisa membuka profil, mengganti password, atau keluar. Tombol di sebelahnya mengganti tampilan antara mode terang dan mode gelap.",
};

const help = {
  target: '[data-tour="help"]',
  title: "Butuh panduan lagi?",
  text: "Klik tombol ini kapan saja untuk mengulang panduan. Selamat menggunakan!",
};

const consumerSteps = (appName) => [
  {
    title: `Selamat datang di ${appName}`,
    text: "Kami pandu Anda mengenal fitur utamanya dalam beberapa langkah singkat. Anda bisa melewatinya kapan saja dan membukanya lagi lewat tombol bantuan di bilah atas.",
  },
  {
    target: '[data-tour="create-case"]',
    title: "Ajukan pengaduan",
    text: "Mulai pengaduan dari sini. Pengaduan diisi dalam empat langkah: Data Pelapor, Data Terlapor, Data Pengaduan, serta Kronologi dan tuntutan. Isian tersimpan sebagai draf sehingga bisa dilanjutkan nanti.",
  },
  {
    target: sidebar("/cases"),
    title: "Menu Pengaduan",
    text: "Semua pengaduan Anda ada di sini beserta status terbarunya. Buka salah satu untuk melihat detail, riwayat status, dan berkas yang dapat diunduh.",
  },
  {
    target: '[data-tour="my-cases"], [data-tour="no-cases"]',
    title: "Status pengaduan Anda",
    text: "Pengaduan terbaru dan statusnya tampil di Beranda, mulai dari Draf, Diajukan, Disetujui, Diproses, hingga Selesai.",
  },
  {
    target: sidebar("/courts"),
    title: "Jadwal sidang",
    text: "Setelah pengaduan disetujui dan sidang dijadwalkan, tanggal, waktu, dan lokasinya bisa Anda lihat di sini. Pemberitahuannya juga dikirim ke email Anda.",
  },
  {
    target: '[data-tour="how-it-works"]',
    title: "Alur penyelesaian",
    text: "Empat tahap yang dilalui pengaduan: diajukan, berkas diverifikasi petugas, proses penyelesaian, lalu putusan.",
  },
  {
    target: '[data-tour="chat"]',
    title: "Asisten BPSK",
    text: "Bingung soal prosedur atau persyaratan? Tanyakan kepada chatbot kapan saja. Asisten juga dapat menampilkan status pengaduan Anda.",
  },
  account,
  help,
];

const staffSteps = (appName) => [
  {
    title: `Selamat datang di ${appName}`,
    text: "Panduan singkat untuk petugas: dari ringkasan pengaduan di Beranda sampai pengelolaan pengaduan dan persidangan. Anda bisa melewatinya kapan saja dan membukanya lagi lewat tombol bantuan di bilah atas.",
  },
  {
    target: '[data-tour="attention"]',
    title: "Perlu perhatian Anda",
    text: "Pintasan ke pekerjaan yang menunggu: aduan yang perlu diverifikasi, pengaduan yang siap dijadwalkan sidang, dan sidang yang akan datang. Klik untuk langsung menuju daftarnya.",
  },
  {
    target: '[data-tour="stats"]',
    title: "Ringkasan angka",
    text: "Kartu ini merangkum jumlah aduan, status penanganan, dan total kerugian pada periode terpilih. Klik sebuah kartu untuk membuka daftar pengaduan dengan status yang sesuai.",
  },
  {
    target: '[data-tour="period"]',
    title: "Atur periode",
    text: "Pilih periode ringkasan: hari ini, minggu ini, bulan ini, tahun ini, atau rentang kustom. Bila Anda menangani lebih dari satu wilayah kerja, filter wilayahnya juga ada di sini.",
  },
  {
    target: '[data-tour="trend"]',
    title: "Tren harian",
    text: "Grafik tren aduan masuk, pengaduan selesai, atau kerugian per hari. Ganti metriknya lewat tombol di pojok kanan atas kartu.",
  },
  {
    target: sidebar("/cases"),
    title: "Daftar Pengaduan",
    text: "Kelola pengaduan di wilayah Anda: verifikasi berkas (setujui atau tolak dengan alasan), unduh laporan, dan buka detail pengaduan untuk menyelesaikannya.",
  },
  {
    target: sidebar("/courts"),
    title: "Persidangan",
    text: "Jadwalkan sidang beserta anggota majelis dan panitera, lalu catat hasil sidang dan berita acaranya.",
  },
  account,
  help,
];

export const buildTourSteps = (isStaff, appName = "BPSK Banten") => ({
  steps: isStaff ? staffSteps(appName) : consumerSteps(appName),
  probe: isStaff ? '[data-tour="attention"]' : '[data-tour="create-case"]',
});
