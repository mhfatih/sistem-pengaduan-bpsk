import { useCallback, useEffect, useRef, useState } from "react";

// Pola fetch satu data (loading, error, reload) yang dipakai di hampir semua halaman Detail/Edit
export const useFetch = (fetchFn, deps = [], { skip = false, errorPrefix = "Gagal mengambil data" } = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState(null);

  const versi = useRef(0);

  const refetch = useCallback(async () => {
    if (skip) return;
    const milik = ++versi.current;
    try {
      setError(null);
      setLoading(true);
      const result = await fetchFn();
      if (milik === versi.current) setData(result);
    } catch (err) {
      setError(`${errorPrefix}: ${err.message}`);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  // Muat ulang di belakang layar: tanpa indikator loading, data lama tetap tampil kalau permintaan gagal.
  const refreshSilently = useCallback(async () => {
    if (skip) return;
    const milik = versi.current;
    try {
      const result = await fetchFn();
      if (milik !== versi.current) return; // filter sudah berganti, hasil lama diabaikan
      setError(null);
      setData((lama) => (JSON.stringify(lama) === JSON.stringify(result) ? lama : result));
    } catch {
      // dicoba lagi pada putaran berikutnya
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, setData, loading, error, refetch, refreshSilently };
};
