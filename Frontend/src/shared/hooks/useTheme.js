import { useEffect, useState } from "react";

const STORAGE_KEY = "theme";

// Default terang. Mode gelap hanya dipakai bila pengguna sendiri memilihnya lewat tombol tema; pilihannya tersimpan di localStorage.
const getInitialTheme = () => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === "light" || stored === "dark") return stored;
  } catch {
    // localStorage tidak tersedia (mis. private browsing) -- tetap terang
  }
  return "light";
};

export const useTheme = () => {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // abaikan kalau localStorage gak bisa dipakai
    }
  }, [theme]);

  const toggleTheme = () => setTheme((prev) => (prev === "dark" ? "light" : "dark"));

  return { theme, toggleTheme };
};
