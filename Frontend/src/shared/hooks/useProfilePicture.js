import { useEffect, useState } from "react";
import { API_BASE_URL } from "../apiClient";

// Foto profil di-cache per (pengguna, referensi file): memori untuk sesi berjalan, localStorage biar avatar langsung tampil saat login berikutnya
const cache = new Map();
const storageKey = (userId) => `bpsk.avatar.${userId}`;

const readStored = (userId, ref) => {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey(userId)) || "null");
    return saved && saved.ref === ref ? saved.data : null;
  } catch {
    return null;
  }
};

const writeStored = (userId, ref, data) => {
  try {
    localStorage.setItem(storageKey(userId), JSON.stringify({ ref, data }));
  } catch {
    // penyimpanan penuh atau tidak tersedia: abaikan, foto tetap dimuat dari server
  }
};

const blobToDataUrl = (blob) =>
  new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });

const fetchPicture = async (userId, ref) => {
  const res = await fetch(`${API_BASE_URL}/profile/picture/${userId}?v=${encodeURIComponent(ref)}`, { credentials: "include" });
  if (!res.ok) throw new Error("Foto profil tidak tersedia");
  return res.blob();
};

// Mengisi cache dengan foto yang baru diunggah supaya tampil seketika tanpa mengunduhnya lagi dari server.
export const primeProfilePicture = async (userId, ref, blob) => {
  if (!userId || !ref || !blob) return;
  cache.set(`${userId}|${ref}`, URL.createObjectURL(blob));
  const data = await blobToDataUrl(blob);
  if (data) writeStored(userId, ref, data);
};

export const useProfilePicture = (userId, ref) => {
  const key = userId && ref ? `${userId}|${ref}` : null;
  const [loaded, setLoaded] = useState({ key: null, url: null });

  // Cache memori lalu localStorage, tersedia seketika biar avatar nggak berkedip jadi inisial
  let immediate = key ? cache.get(key) || null : null;
  if (key && !immediate) {
    immediate = readStored(userId, ref);
    if (immediate) cache.set(key, immediate);
  }

  useEffect(() => {
    if (!key || cache.has(key)) return undefined;
    let cancelled = false;
    fetchPicture(userId, ref)
      .then(async (blob) => {
        const url = URL.createObjectURL(blob);
        cache.set(key, url);
        if (!cancelled) setLoaded({ key, url });
        const data = await blobToDataUrl(blob);
        if (data) writeStored(userId, ref, data);
      })
      .catch(() => {
        if (!cancelled) setLoaded({ key, url: null });
      });
    return () => {
      cancelled = true;
    };
  }, [key, userId, ref]);

  if (!key) return null;
  return immediate || (loaded.key === key ? loaded.url : null);
};
