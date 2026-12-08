import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileCheck2 } from "lucide-react";
import { getById } from "../api";
import ResultForm from "./ResultForm";
import ScheduleDialog from "./ScheduleDialog";
import FormModal from "../../../shared/components/FormModal";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { useFetch } from "../../../shared/hooks/useFetch";
import { useToast } from "../../../shared/hooks/useToast";
import { useAuth } from "../../../shared/hooks/useAuth";
import { statusLabel } from "../../../shared/utils/statusLabel";
import { PageError, PageLoading } from "../../../ui";

// Popup input hasil sidang: hanya untuk sidang berstatus Terjadwal; status lain ditolak dengan pesan.
// Setelah hasil Selesai atau Tidak Hadir tersimpan, popup form ditutup lebih dulu, baru muncul pertanyaan
// "jadwalkan sidang berikutnya?" dan (bila ya) popup jadwal, sehingga tidak ada popup yang bertumpuk.
const CourtResultDialog = ({ id, onClose, onChanged }) => {
  const toast = useToast();
  const navigate = useNavigate();
  const { permissions } = useAuth();
  const [savedStatus, setSavedStatus] = useState("");
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const { data, loading, error } = useFetch(
    async () => {
      const res = await getById(id);
      if (res.data?.status !== "Scheduled") {
        toast.warning(`Hasil sidang hanya dapat diisi jika status berupa "Terjadwal". Status saat ini: ${statusLabel(res.data?.status)}`);
        onClose?.();
        return null;
      }
      return res.data;
    },
    [id],
    { skip: !id, errorPrefix: "Gagal mengambil data sidang" }
  );

  const caseId = data?.case_id;
  const finish = () => {
    onChanged?.();
    onClose?.();
  };
  // Sidang selesai dan perkara tidak berlanjut: langsung ke halaman penyelesaian pengaduan (bila berhak).
  const finishToComplete = () => {
    finish();
    if (caseId && permissions.includes("cases.update")) navigate(`/cases/${caseId}/complete`);
  };

  if (savedStatus) {
    return (
      <>
        <ConfirmModal
          isOpen={!scheduleOpen}
          title={savedStatus === "Absent" ? "Ketidakhadiran Dicatat" : "Sidang Selesai Dicatat"}
          message={
            savedStatus === "Absent"
              ? "Sidang ini dicatat tidak dihadiri. Menurut Pasal 36 Kepmenperindag 350/MPP/Kep/12/2001, majelis memberi kesempatan terakhir pada sidang berikutnya (paling lambat 5 hari kerja) dengan surat panggilan baru. Jadwalkan sidang berikutnya sekarang?"
              : "Hasil sidang sudah tersimpan. Apakah pengaduan ini berlanjut ke sidang berikutnya? Pilih Tidak jika sudah selesai; Anda akan langsung diarahkan ke halaman penyelesaian pengaduan."
          }
          confirmText="Ya, jadwalkan sidang berikutnya"
          cancelText={savedStatus === "Absent" ? "Nanti saja" : "Tidak, pengaduan selesai"}
          variant="info"
          onConfirm={() => setScheduleOpen(true)}
          onClose={savedStatus === "Absent" ? finish : finishToComplete}
        />
        {scheduleOpen && (
          <ScheduleDialog
            presetCase={{
              id: caseId,
              case_number: data?.case_number,
              reporter_name: data?.reporter_name,
              status: "In Progress",
              work_area_id: data?.work_area_id,
              submitted_at: data?.case_submitted_at,
              verified_at: data?.case_verified_at,
            }}
            onClose={finish}
            onSaved={finish}
          />
        )}
      </>
    );
  }

  return (
    <FormModal title="Input hasil sidang" description="Mencatat putusan, penundaan, atau pembatalan sidang." icon={FileCheck2} onClose={onClose} size="xl">
      {loading || !data ? error ? <PageError message={error} /> : <PageLoading text="Memuat data sidang..." /> : <ResultForm courtId={id} courtData={data} embedded onClose={onClose} onDone={onChanged} onSaved={(st) => setSavedStatus(st)} />}
    </FormModal>
  );
};

export default CourtResultDialog;
