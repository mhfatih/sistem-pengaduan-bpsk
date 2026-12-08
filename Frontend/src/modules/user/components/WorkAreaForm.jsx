import React, { useMemo } from "react";
import { MapPin } from "lucide-react";
import { updateBulkWorkAreas } from "../api";
import { useToast } from "../../../shared/hooks/useToast";
import AccessPicker from "./AccessPicker";

// Wilayah kerja pengguna: boleh kosong (pengguna masyarakat biasa tidak punya wilayah).
const WorkAreaForm = ({ userId, availableWorkAreas, userWorkAreas, onRefresh }) => {
  const toast = useToast();
  const options = useMemo(() => availableWorkAreas.map((r) => ({ id: r.id, name: r.name || r.work_area_name })), [availableWorkAreas]);
  const initialIds = useMemo(() => userWorkAreas.map((item) => item.work_area_id), [userWorkAreas]);

  return (
    <AccessPicker
      icon={MapPin}
      title="Cakupan wilayah kerja"
      label="Pilih wilayah kerja"
      placeholder="-- Pilih dan tambahkan wilayah kerja --"
      hint="Petugas hanya melihat pengaduan dari wilayah kerja yang dipilih. Kosongkan untuk pengguna masyarakat biasa."
      options={options}
      initialIds={initialIds}
      tone="ok"
      saveLabel="Simpan wilayah kerja"
      emptyText="Belum ada wilayah dipilih."
      onSave={async (ids) => {
        try {
          await updateBulkWorkAreas(userId, ids);
          toast.success("Wilayah kerja pengguna berhasil diperbarui");
          onRefresh();
        } catch (err) {
          toast.error("Gagal memperbarui wilayah kerja: " + err.message);
        }
      }}
    />
  );
};

export default WorkAreaForm;
