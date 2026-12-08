// Nama modul (kunci di database) ke label Bahasa Indonesia di matriks hak akses; sama dengan kolom `label` tabel modules
const MODULE_LABELS = {
  Cases: "Pengaduan",
  Courts: "Persidangan",
  Config: "Konfigurasi",
  Dashboard: "Beranda",
  Masters: "Master Data",
  Menus: "Menu",
  Modules: "Modul",
  Officers: "Daftar Petugas",
  Permissions: "Hak Akses",
  WorkAreas: "Wilayah Kerja",
  Roles: "Role",
  Settings: "Pengaturan",
  Cities: "Kabupaten/Kota",
  Users: "Pengguna",
};

export const moduleLabel = (name) => {
  if (!name) return "-";
  const key = String(name).replace(/_/g, " ");
  return MODULE_LABELS[key] || key;
};
