export const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// checkAuth() dipanggil di semua halaman termasuk publik, jadi 401 di sini wajar; kalau di-redirect ke /login bakal reload terus
const PUBLIC_PATHS = ["/login", "/register", "/forgot-password", "/reset-password", "/verify-otp"];

// Pesan galat server yang masih Inggris atau teknis (region, territory, user) diterjemahkan ke Indonesia di sini
const MESSAGE_MAP = {
  "Data not found": "Data tidak ditemukan",
  "User not found": "Pengguna tidak ditemukan",
  "Role not found": "Role tidak ditemukan",
  "Region not found": "Wilayah kerja tidak ditemukan",
  "Case not found": "Pengaduan tidak ditemukan",
  "Territory not found": "Kabupaten/Kota tidak ditemukan",
  "Permission not found": "Hak akses tidak ditemukan",
  "Module not found": "Modul tidak ditemukan",
  "Relation not found": "Relasi tidak ditemukan",
  "Parent menu not found": "Menu induk tidak ditemukan",
  "OTP not found": "OTP tidak ditemukan",
  "Invalid status": "Status tidak sesuai untuk aksi ini",
  "Invalid case status": "Status pengaduan tidak sesuai untuk aksi ini",
  "Invalid court status": "Status sidang tidak sesuai untuk aksi ini",
  "Invalid input status": "Status yang dipilih tidak valid",
  Forbidden: "Anda tidak memiliki akses untuk aksi ini",
  "Schedule date cannot be in the past": "Tanggal sidang tidak boleh sebelum hari ini",
  "Required field must be filled": "Lengkapi semua isian yang wajib diisi",
};
const TERM_MAP = { user: "pengguna", region: "wilayah kerja", territory: "kabupaten/kota", permission: "hak akses", module: "modul" };

export const translateMessage = (message) => {
  if (typeof message !== "string") return message;
  if (MESSAGE_MAP[message]) return MESSAGE_MAP[message];
  return message.replace(/\b(user|region|territory|permission|module)\b/gi, (word) => {
    const term = TERM_MAP[word.toLowerCase()];
    return word[0] === word[0].toUpperCase() ? term[0].toUpperCase() + term.slice(1) : term;
  });
};

export const apiClient = async (endpoint, options = {}) => {
  const { method = "GET", body, headers = {} } = options;

  const config = {
    method,
    credentials: "include", // cookie dikirim otomatis
    headers: {
      ...headers,
      ...(body && !(body instanceof FormData) ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? (body instanceof FormData ? body : JSON.stringify(body)) : undefined,
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

    // 401 = belum login, paksa login ulang. 403 = nggak punya izin, jangan logout; biar komponen pemanggil yang nampilin pesannya
    if (response.status === 401) {
      console.warn("⚠️ Sesi login berakhir");
      // /me adalah probe "apakah saya login?" di semua halaman, jadi 401-nya jangan di-redirect
      const isAuthProbe = endpoint === "/me";
      const isPublicPage = typeof window !== "undefined" && PUBLIC_PATHS.includes(window.location.pathname);
      if (typeof window !== "undefined" && !isPublicPage && !isAuthProbe) {
        window.location.href = "/login";
      }
      throw new Error("Sesi login berakhir. Silakan login kembali.");
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(translateMessage(data.message) || `Terjadi kesalahan: ${response.status}`);
    }

    return data;
  } catch (err) {
    console.error("apiClient error:", err);
    throw err;
  }
};
