-- Mengganti nilai status pengaduan "Cancelled" menjadi "Withdrawn" (tampil sebagai "Dicabut" di aplikasi).
-- Status persidangan (tabel courts) TIDAK diubah: "Cancelled" pada sidang tetap tampil "Dibatalkan".
-- Jalankan sekali pada setiap database (lokal dan hosting).
UPDATE cases SET status = 'Withdrawn' WHERE status = 'Cancelled';
