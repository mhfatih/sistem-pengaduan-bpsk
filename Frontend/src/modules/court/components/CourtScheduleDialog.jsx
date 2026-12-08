import React from "react";
import { CalendarClock } from "lucide-react";
import { getById } from "../api";
import ScheduleForm from "./ScheduleForm";
import FormModal from "../../../shared/components/FormModal";
import { useFetch } from "../../../shared/hooks/useFetch";
import { PageError, PageLoading } from "../../../ui";

// Popup atur jadwal persidangan: memuat data sidang lalu menampilkan form jadwal (tanggal, waktu, majelis, panitera) di dalam popup.
const CourtScheduleDialog = ({ id, onClose, onChanged }) => {
  const { data, loading, error } = useFetch(() => getById(id).then((res) => res.data), [id], {
    skip: !id,
    errorPrefix: "Gagal mengambil data persidangan",
  });

  return (
    <FormModal title="Atur jadwal persidangan" description="Menentukan atau mengubah tanggal dan waktu persidangan." icon={CalendarClock} onClose={onClose} size="xl">
      {loading ? <PageLoading text="Memuat data persidangan..." /> : error ? <PageError message={error} /> : <ScheduleForm courtId={id} courtData={data} embedded onClose={onClose} onDone={onChanged} />}
    </FormModal>
  );
};

export default CourtScheduleDialog;
