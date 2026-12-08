// Isi awal basis pengetahuan chatbot. Hanya dipakai sekali saat tabel chat_knowledge dibuat;
// setelah itu isinya dikelola admin lewat menu Chatbot.
export const KNOWLEDGE_SEED = [
  {
    code: "K01",
    title: "Pengertian dan putusan BPSK",
    content: "BPSK menyelesaikan sengketa antara pelaku usaha dan konsumen di luar pengadilan melalui konsiliasi, mediasi, atau arbitrase; dibentuk pemerintah di daerah tingkat II (kabupaten/kota). Tugasnya menerima dan memeriksa pengaduan konsumen, memanggil pelaku usaha dan saksi, lalu memutus sengketa. Metode dipilih atas persetujuan para pihak: pada konsiliasi BPSK mempertemukan para pihak dan penyelesaiannya diserahkan kepada mereka, pada mediasi BPSK menjadi penasihat dan penyelesaiannya tetap diserahkan kepada para pihak, sedangkan pada arbitrase para pihak menyerahkan penyelesaian sepenuhnya kepada BPSK dan hasilnya final dan mengikat. Putusan wajib keluar paling lambat 21 hari kerja setelah gugatan diterima; keberatan atas putusan diajukan ke pengadilan negeri paling lambat 14 hari kerja setelah menerima pemberitahuan putusan. Pengaduan dan penyelesaian sengketa tidak dipungut biaya (gratis), dan pengaduan diajukan online lewat akun tanpa harus datang ke kantor.",
  },
  {
    code: "K02",
    title: "Akun dan verifikasi",
    content: "Daftar di halaman Registrasi dengan nama lengkap, email, serta password dan konfirmasinya (minimal enam karakter). Kode OTP dikirim ke email untuk verifikasi akun dan berlaku lima menit; bila belum masuk, periksa folder spam lalu minta kirim ulang setelah 60 detik. Login memakai email, password, dan kode captcha. Bisa juga daftar atau masuk memakai akun Google lewat tombol Google di halaman Masuk atau Registrasi, tanpa kode OTP. Lupa password: masukkan email di halaman Lupa Password, lalu sistem mengirim tautan atur ulang password ke email itu (berlaku 15 menit).",
  },
  {
    code: "K03",
    title: "Pengajuan pengaduan",
    content: "Mulai dari menu Pengaduan lalu tombol Tambah pengaduan. Dokumen yang disiapkan: KTP (wajib), foto atau pindaian nota/bon (wajib), dan bukti lain bila ada (misalnya foto barang atau tangkapan layar percakapan dengan penjual); dokumen pendukung bersifat opsional, hanya jika mengadu mewakili konsumen atau dalam keadaan khusus (misalnya surat kuasa). Berkas berformat PDF, JPG, atau PNG maksimal 5 MB. Empat langkah: Data Pelapor (identitas lengkap, kontak, alamat, wilayah, unggah KTP), Data Terlapor (identitas dan alamat pelaku usaha; boleh lebih dari satu), Data Pengaduan (tipe pengaduan, lokasi dan waktu kejadian, jenis nota/bon beserta berkasnya, saksi dan bukti lain, jenis kerugian material atau fisik beserta rinciannya), serta Kronologi dan Tuntutan (kronologi lengkap; tuntutan: penggantian barang/jasa, pengembalian uang, perawatan kesehatan, pemberian santunan, teguran kepada pelaku usaha, moril, atau lain-lain). Pengaduan baru berstatus Draf; setelah keempat langkah terisi, pelapor menekan Kirim Pengaduan, sistem memeriksa kelengkapan lalu status menjadi Diajukan dan pelapor menerima email konfirmasi; nomor register belum terbit saat itu. Data bisa diubah saat Draf atau Ditolak, tidak setelah Diajukan; Draf dapat dihapus.",
  },
  {
    code: "K04",
    title: "Verifikasi, status, dan pencabutan",
    content: "Pelapor memantau status pengaduan di menu Pengaduan. Pada status Diajukan, admin wilayah memverifikasi: Disetujui (nomor register terbit otomatis) atau Ditolak disertai alasan, lalu pelapor dapat memperbaiki dan mengirim ulang. Setelah disetujui, admin menjadwalkan sidang dan status menjadi Diproses saat sidang pertama dijadwalkan. Perkara ditutup dengan hasil putusan: Perdamaian, Gugatan Dikabulkan, Gugatan Ditolak, atau Gugur; status menjadi Selesai. Berkas yang dapat diunduh pelapor: berkas pengaduan sejak pengaduan disetujui dan nomor register terbit, berita acara setiap sidang yang sudah selesai, serta berkas putusan hanya setelah pengaduan berstatus Selesai. Cara mencabut pengaduan: pengaduan berstatus Diajukan, Disetujui, atau Diproses dapat dicabut pelapor sendiri lewat tombol Cabut Pengaduan setelah konfirmasi; yang dicabut dihentikan permanen dan tidak dapat dilanjutkan, tetapi pelapor dapat membuat pengaduan baru dari awal. Draf cukup dihapus, sedangkan Selesai dan Dicabut sudah final.",
  },
  {
    code: "K05",
    title: "Persidangan dan notifikasi",
    content: "Jadwal sidang tampil di halaman Persidangan (tanggal, waktu, status: Terjadwal, Selesai, Dijadwalkan Ulang, atau Dibatalkan). Sidang diperiksa oleh majelis BPSK yang beranggotakan jumlah ganjil, paling sedikit tiga orang, mewakili unsur pemerintah, konsumen, dan pelaku usaha; ketua majelis berasal dari unsur pemerintah dan majelis dibantu seorang panitera. Admin wilayah memilih anggota majelis dan panitera dari daftar petugas wilayah kerja perkara saat menjadwalkan sidang. Setelah sidang, admin mencatat hasil termasuk kehadiran pelapor dan terlapor. Sidang kedua adalah kesempatan terakhir: jika konsumen tidak hadir, gugatan gugur; jika pelaku usaha tidak hadir, gugatan dikabulkan. Email notifikasi dikirim di tiap tahap: konfirmasi pengajuan, hasil verifikasi, jadwal sidang (kepada pelapor dan terlapor), hasil sidang, penyelesaian, dan pencabutan pengaduan.",
  },
  {
    code: "K06",
    title: "Wilayah kerja",
    content: "Ada dua wilayah kerja. WKP I: Kabupaten Tangerang, Kota Tangerang, Kota Tangerang Selatan. WKP II: Kabupaten Serang, Kota Serang, Kota Cilegon, Kabupaten Pandeglang, Kabupaten Lebak. Pengaduan ditangani admin wilayah kerja sesuai kabupaten/kota pelapor, dan perkara yang disidangkan diperiksa oleh majelis BPSK (unsur pemerintah, konsumen, dan pelaku usaha) pada wilayah kerja tersebut. Alamat, kontak, dan jam operasional diambil dari tool info_wilayah_kerja.",
  },
  {
    code: "K07",
    title: "Batasan chatbot",
    content: "Chatbot hanya membantu menjelaskan layanan, mengecek status kasus, dan memberi informasi kantor. Chatbot tidak mengambil keputusan, tidak memberi nasihat atau rekomendasi hukum, dan tidak menyelesaikan sengketa (penyelesaian lewat mekanisme BPSK). Untuk informasi yang tidak tersedia, hubungi kantor BPSK Provinsi Banten.",
  },
];
