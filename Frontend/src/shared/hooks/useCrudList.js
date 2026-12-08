import { useCallback, useEffect, useState } from "react";
import { useDebouncedValue } from "./useDebouncedValue";
import { useToast } from "./useToast";

// Logika bersama halaman daftar: data per halaman, pencarian (debounce), pagination, hapus dengan konfirmasi. `extra` memicu ambil ulang
export const useCrudList = ({ fetcher, remover, label, extra = {} }) => {
  const toast = useToast();
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);

  const [removeId, setRemoveId] = useState(null);
  const [removing, setRemoving] = useState(false);

  const extraKey = JSON.stringify(extra);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetcher({ search: debouncedSearch, page, perPage, ...JSON.parse(extraKey) });
      setData(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      console.error(err);
      toast.error(`Gagal mengambil data ${label}`);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, page, perPage, extraKey, toast]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onSearch = (value) => {
    setSearch(value);
    setPage(1);
  };

  const confirmRemove = async () => {
    try {
      setRemoving(true);
      await remover(removeId);
      setRemoveId(null);
      toast.success(`Data ${label} berhasil dihapus`);
      fetchData();
    } catch (err) {
      console.error(err);
      toast.error(err?.message ? `Gagal menghapus ${label}: ${err.message}` : `Gagal menghapus ${label}`);
    } finally {
      setRemoving(false);
    }
  };

  return {
    data,
    meta,
    page,
    perPage,
    loading,
    search,
    setPage,
    setPerPage: (n) => {
      setPage(1);
      setPerPage(n);
    },
    onSearch,
    refetch: fetchData,
    askRemove: setRemoveId,
    confirmProps: {
      isOpen: removeId != null,
      title: `Hapus ${label}`,
      message: `Apakah Anda yakin ingin menghapus ${label} ini? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: "Ya, hapus",
      variant: "danger",
      isLoading: removing,
      onConfirm: confirmRemove,
      onClose: () => !removing && setRemoveId(null),
    },
  };
};
