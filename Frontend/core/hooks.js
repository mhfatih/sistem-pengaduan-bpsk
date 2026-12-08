import { useEffect, useState, useCallback } from "react";

export const useCrud = (api) => {
  const [data, setData] = useState([]);
  const [meta, setMeta] = useState(null);
  const [selectedData, setSelectedData] = useState(null);
  const [mode, setMode] = useState(null);

  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const fetchData = useCallback(async () => {
    try {
      const res = await api.getAll(page, perPage);
      setData(res.data || []);
      setMeta(res.meta);
    } catch (err) {
      console.error(err);
      alert("Gagal mengambil data");
    }
  }, [api, page, perPage]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openView = async (id) => {
    const res = await api.getById(id);
    setSelectedData(res.data);
    setMode("view");
  };

  const openEdit = async (id) => {
    const res = await api.getById(id);
    setSelectedData(res.data);
    setMode("edit");
  };

  const openCreate = () => {
    setSelectedData(null);
    setMode("create");
  };

  const save = async (form) => {
    try {
      if (mode === "edit") {
        await api.update(selectedData.id, form);
      } else if (mode === "create") {
        await api.create(form);
      }

      close();
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Gagal menyimpan data");
    }
  };

  const remove = async (id) => {
    if (!confirm("Yakin mau hapus data ini?")) return;
    try {
      await api.remove(id);
      fetchData();
    } catch (err) {
      console.error(err);
      alert("Gagal hapus data");
    }
  };

  const close = () => {
    setSelectedData(null);
    setMode(null);
  };

  return {
    data,
    meta,
    page,
    perPage,
    setPage,
    setPerPage,
    mode,
    selectedData,
    openView,
    openEdit,
    openCreate,
    save,
    remove,
    close,
  };
};
