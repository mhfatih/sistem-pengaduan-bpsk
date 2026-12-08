# Sistem Pengaduan Konsumen BPSK Provinsi Banten

Aplikasi web pengaduan konsumen dengan chatbot, dibuat untuk skripsi "Perancangan Sistem Informasi Pengaduan Konsumen Berbasis Web dengan Integrasi Chatbot pada BPSK Provinsi Banten" di Program Studi Informatika
Universitas Sultan Ageng Tirtayasa.

Sistem yang berjalan: https://bpsk-banten.vercel.app

## Fitur

- Registrasi dengan verifikasi OTP, login dengan email atau akun Google
- Pengajuan pengaduan, verifikasi berkas, penjadwalan sidang, dan penyelesaian kasus
- Dokumen PDF (formulir pengaduan dan surat panggilan sidang) serta notifikasi email
- Hak akses berbasis peran (User, Admin, Superadmin) dan wilayah kerja
- Chatbot berbasis RAG dengan n8n dan Gemini, beserta pengelolaan informasi dan log pertanyaan

## Teknologi

React, Vite, Tailwind CSS, Express, MySQL, n8n, dan Google Gemini.

## Struktur

```
Backend/    REST API (Express) dan skema basis data
Frontend/   antarmuka web (React + Vite)
chatbot/    workflow n8n dan pengujian RAGAS
```

## Menjalankan di komputer lokal

Kebutuhan: Node.js 22 dan MySQL 8 atau MariaDB.

### 1. Basis data

```bash
mysql -u root -p -e "CREATE DATABASE bpsk_db CHARACTER SET utf8mb4"
mysql -u root -p bpsk_db -e "source Backend/database/skema.sql"
mysql -u root -p bpsk_db -e "source Backend/database/data_awal.sql"
```

### 2. Back-end

```bash
cd Backend
cp .env.example .env    # isi koneksi basis data, JWT_SECRET, dan email
npm install
npm run dev
```

### 3. Front-end

```bash
cd Frontend
cp .env.example .env
npm install
npm run dev
```

Buka http://localhost:5173.

### 4. Akun Superadmin pertama

Daftar akun lewat halaman registrasi (kode OTP dikirim ke email, sehingga pengaturan email di `.env` harus terisi),
lalu jalankan perintah SQL berikut dengan email akun tersebut:

```sql
SET @email = 'admin@example.com';
UPDATE users SET is_verified = 1, verified_at = NOW() WHERE email = @email;
DELETE FROM user_roles WHERE user_id = (SELECT id FROM users WHERE email = @email);
INSERT INTO user_roles (user_id, role_id)
SELECT users.id, roles.id FROM users JOIN roles ON roles.name = 'Superadmin' WHERE users.email = @email;
```

### 5. Chatbot (opsional)

Lihat [chatbot/README.md](chatbot/README.md).
