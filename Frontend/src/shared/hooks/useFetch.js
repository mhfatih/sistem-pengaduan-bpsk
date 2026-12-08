import { useCallback, useEffect, useState } from "react";

// Pola fetch satu data (loading, error, reload) yang dipakai di hampir semua halaman Detail/Edit
export const useFetch = (fetchFn, deps = [], { skip = false, errorPrefix = "Gagal mengambil data" } = {}) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState(null);

  const refetch = useCallback(async () => {
    if (skip) return;
    try {
      setError(null);
      setLoading(true);
      const result = await fetchFn();
      setData(result);
    } catch (err) {
      setError(`${errorPrefix}: ${err.message}`);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, setData, loading, error, refetch };
};
