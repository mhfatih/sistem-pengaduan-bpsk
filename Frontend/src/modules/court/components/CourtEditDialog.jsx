import React from "react";
import { Pencil } from "lucide-react";
import { getById } from "../api";
import CourtForm from "./CourtForm";
import FormModal from "../../../shared/components/FormModal";
import { useFetch } from "../../../shared/hooks/useFetch";
import { PageError, PageLoading } from "../../../ui";

// Popup ubah data sidang: memuat data sidang lalu menampilkan form ubah di dalam popup.
const CourtEditDialog = ({ id, onClose, onChanged }) => {
  const { data, loading, error } = useFetch(() => getById(id).then((res) => res.data), [id], {
    skip: !id,
    errorPrefix: "Gagal mengambil data sidang",
  });

  return (
    <FormModal title="Ubah data sidang" description="Perbarui status, jadwal, atau hasil persidangan." icon={Pencil} onClose={onClose} size="xl">
      {loading ? <PageLoading text="Memuat data sidang..." /> : error ? <PageError message={error} /> : <CourtForm courtId={id} courtData={data} onRefresh={onChanged} embedded onClose={onClose} />}
    </FormModal>
  );
};

export default CourtEditDialog;
