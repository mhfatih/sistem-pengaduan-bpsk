# BPSK Banten: Frontend

Antarmuka sistem pengaduan BPSK Banten (desain modern minimalis, mode terang dan gelap). Memakai Backend di `../Backend`.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

`.env` berisi `VITE_API_URL` (alamat API Backend). Untuk pengembangan lokal, Backend perlu mengizinkan asal frontend ini lewat
`CORS_ORIGIN` (boleh lebih dari satu, dipisah koma), mis. `CORS_ORIGIN=http://localhost:5173`.

## Sistem desain

- **Gaya**: modern minimalis, aksen biru navy, font Inter (dibundel lewat `@fontsource-variable/inter`, tanpa CDN).
- **Mode terang dan gelap**: semua warna berupa token CSS di `src/index.css` (`--canvas`, `--surface`, `--ink`, `--accent`, ...).
  Mode gelap cukup menukar nilai token lewat kelas `dark` pada `<html>`, jadi komponen tidak butuh awalan `dark:`.
  Tombol ganti tema ada di bilah atas (dan di halaman login/landing); pilihan tersimpan di `localStorage`.
- **Komponen dasar**: `src/ui/` (Button, Field/Input/Select/Textarea, Card, Badge, Modal/ConfirmDialog, Table/Pagination,
  PageHeader/Alert/Segmented/DescriptionList, FilePicker) dan pola halaman daftar/form di `src/ui/crud.jsx`.
- **Peta warna Tailwind**: `tailwind.config.js` (`bg-surface`, `text-ink`, `text-muted`, `border-line`, `bg-accent`, `text-ok`, `bg-bad-soft`, ...).

## Struktur

```
src/
  ui/                komponen dasar sistem desain
  shared/            hooks, context, util, dan pembungkus bersama (FormModal, DetailRows, ...)
  modules/<modul>/   api.js, routes.jsx, pages/, components/ per modul (auth, dashboard, case, court, master data, ...)
```
