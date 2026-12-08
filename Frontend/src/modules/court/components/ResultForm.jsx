import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, FileCheck2, FileText } from "lucide-react";
import { result, uploadMinutes, getMinutesUrl } from "../api";
import { useToast } from "../../../shared/hooks/useToast";
import { useAuth } from "../../../shared/hooks/useAuth";
import { statusLabel } from "../../../shared/utils/statusLabel";
import AttendanceFields from "./AttendanceFields";
import ScheduleDialog from "./ScheduleDialog";
import ConfirmModal from "../../../shared/components/ConfirmModal";
import { Button, Card, CardHeader, CardBody, Field, Select, Textarea } from "../../../ui";
import FilePicker from "../../../ui/FilePicker";

const ResultForm = ({ courtId, courtData, embedded = false, onClose, onDone, onSaved }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const { permissions } = useAuth();

  const [formData, setFormData] = useState({
    status: "",
    settlement_method: "",
    court_result: "",
    reason: "",
    reporter_present: "",
    reported_present: "",
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const caseId = courtData?.case_id;
  const [minutesFile, setMinutesFile] = useState(null);
  // Setelah sidang diselesaikan: tanya apakah perkara berlanjut ke sidang berikutnya.
  const [askNext, setAskNext] = useState(false);
  const [savedStatus, setSavedStatus] = useState("");
  const [scheduleOpen, setScheduleOpen] = useState(false);

  const goToCase = () => {
    if (embedded) {
      onDone?.();
      onClose?.();
    } else navigate(caseId ? `/cases/${caseId}/view` : "/cases");
  };
  // Sidang selesai dan perkara tidak berlanjut: langsung ke halaman penyelesaian pengaduan (bila berhak), bila tidak ke detail.
  const goToComplete = () => {
    if (caseId && permissions.includes("cases.update")) {
      if (embedded) {
        onDone?.();
        onClose?.();
      }
      navigate(`/cases/${caseId}/complete`);
    } else goToCase();
  };

  useEffect(() => {
    if (courtData) {
      setFormData({
        status: "", // Dikosongkan agar pengguna memilih status perubahan dari "Scheduled"
        settlement_method: courtData.settlement_method || courtData.case_settlement_method || "",
        court_result: courtData.court_result || "",
        reason: courtData.reason || "",
        reporter_present: courtData.reporter_present == null ? "" : String(!!Number(courtData.reporter_present)),
        reported_present: courtData.reported_present == null ? "" : String(!!Number(courtData.reported_present)),
      });
    }
  }, [courtData]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.status) newErrors.status = "Silakan pilih status hasil sidang";

    if (formData.status === "Completed" || formData.status === "Absent") {
      if (!formData.reporter_present) newErrors.reporter_present = "Kehadiran pelapor wajib dicatat";
      if (!formData.reported_present) newErrors.reported_present = "Kehadiran terlapor wajib dicatat";
    }
    if (formData.status === "Absent" && formData.reporter_present === "true" && formData.reported_present === "true") {
      newErrors.reporter_present = "Status Tidak Hadir dipakai bila ada pihak yang tidak hadir";
      newErrors.reported_present = "Jika semua pihak hadir, pilih status Selesai atau Dijadwalkan ulang";
    }

    if (formData.status === "Completed" && !minutesFile && !courtData?.minutes_file) {
      newErrors.minutes_file = "Berita acara sidang wajib diunggah";
    }

    if (formData.status === "Completed") {
      if (!formData.settlement_method) newErrors.settlement_method = "Metode penyelesaian wajib dipilih";
      if (!formData.court_result.trim()) newErrors.court_result = "Hasil sidang wajib diisi";
    } else if (formData.status === "Rescheduled" || formData.status === "Cancelled") {
      if (!formData.reason.trim()) newErrors.reason = `Alasan untuk status ${statusLabel(formData.status)} wajib diisi`;
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    const payload = { status: formData.status };
    if (formData.status === "Completed" || formData.status === "Absent") {
      payload.reporter_present = formData.reporter_present === "true";
      payload.reported_present = formData.reported_present === "true";
    }
    if (formData.status === "Completed") {
      payload.settlement_method = formData.settlement_method;
      payload.court_result = formData.court_result;
    } else if (formData.status === "Rescheduled" || formData.status === "Cancelled") {
      payload.reason = formData.reason;
    }

    try {
      setSubmitting(true);
      // Berita acara diunggah lebih dulu; server mewajibkannya ada sebelum sidang bisa diselesaikan.
      if (minutesFile) await uploadMinutes(courtId, minutesFile);
      await result(courtId, payload);
      toast.success(`Hasil sidang berhasil diperbarui dengan status: ${statusLabel(formData.status)}`);

      if ((formData.status === "Completed" || formData.status === "Absent") && caseId) {
        // Dalam popup, pertanyaan "sidang berikutnya" ditangani popup induk setelah form ini ditutup.
        if (embedded && onSaved) onSaved(formData.status);
        else {
          setSavedStatus(formData.status);
          setAskNext(true);
        }
      } else goToCase();
    } catch (err) {
      toast.error("Gagal menyimpan hasil sidang: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const Outer = embedded ? "div" : Card;
  const Body = embedded ? "div" : CardBody;

  return (
    <Outer>
      {!embedded && <CardHeader icon={FileCheck2} title="Formulir hasil keputusan sidang" subtitle="Catat putusan, penundaan, atau pembatalan sidang" />}
      <Body>
        <form onSubmit={handleSave} className="space-y-5" noValidate>
          <Field label="Status sidang" required error={errors.status} hint="Pilih Selesai jika sidang berjalan dan ada hasilnya, Tidak Hadir jika ada pihak yang tidak hadir (sidang berikutnya dijadwalkan sebagai sidang baru), Dijadwalkan Ulang jika sidang yang sama ditunda ke tanggal lain, atau Dibatalkan jika tidak jadi digelar.">
            <Select name="status" value={formData.status} onChange={handleChange} disabled={submitting} error={!!errors.status}>
              <option value="">-- Pilih status hasil sidang --</option>
              <option value="Completed">Selesai</option>
              <option value="Absent">Tidak hadir</option>
              <option value="Rescheduled">Dijadwalkan ulang</option>
              <option value="Cancelled">Dibatalkan</option>
            </Select>
          </Field>

          {(formData.status === "Completed" || formData.status === "Absent") && <AttendanceFields values={formData} onChange={handleChange} errors={errors} disabled={submitting} />}

          {formData.status === "Completed" && (
            <div className="space-y-5 border-t border-line pt-5">
              <Field
                label="Metode penyelesaian"
                required
                error={errors.settlement_method}
                hint={
                  courtData?.case_settlement_method
                    ? `Metode sudah ditetapkan pada sidang sebelumnya (${courtData.case_settlement_method}) dan sama untuk seluruh sidang pengaduan ini (Pasal 4 Kepmenperindag 350/MPP/Kep/12/2001).`
                    : "Cara penyelesaian sengketa yang dipilih para pihak; satu pengaduan hanya memakai satu metode."
                }
              >
                <Select name="settlement_method" value={formData.settlement_method} onChange={handleChange} disabled={submitting || !!courtData?.case_settlement_method} error={!!errors.settlement_method}>
                  <option value="">-- Pilih metode --</option>
                  <option value="Arbitrase">Arbitrase</option>
                  <option value="Konsiliasi">Konsiliasi</option>
                  <option value="Mediasi">Mediasi</option>
                </Select>
              </Field>
              <Field label="Hasil sidang / deskripsi putusan" required error={errors.court_result} hint={formData.settlement_method === "Arbitrase" ? "Ringkasan putusan majelis pada sidang ini; putusan arbitrase dapat memuat sanksi administratif (Pasal 37 ayat 5)." : formData.settlement_method ? "Ringkasan kesepakatan para pihak pada sidang ini; hasil konsiliasi atau mediasi tidak memuat sanksi administratif (Pasal 37 ayat 3 Kepmenperindag 350/MPP/Kep/12/2001)." : "Ringkasan kesepakatan atau putusan majelis pada sidang ini."}>
                <Textarea name="court_result" rows={4} value={formData.court_result} onChange={handleChange} disabled={submitting} error={!!errors.court_result} placeholder="Contoh: Kedua belah pihak bersepakat damai dengan ganti rugi..." />
              </Field>
            </div>
          )}

          {/* Berita acara sidang: wajib saat Selesai, opsional untuk status lain */}
          {formData.status && (
            <div className="border-t border-line pt-5">
              <Field
                label={formData.status !== "Completed" ? "Berita acara sidang (opsional)" : "Berita acara sidang"}
                required={formData.status === "Completed"}
                error={errors.minutes_file}
                hint="Pindaian atau foto berita acara yang sudah ditandatangani majelis dan panitera. Format PDF, JPG, atau PNG, maksimal 5 MB."
              >
                {courtData?.minutes_file && !minutesFile && (
                  <a href={getMinutesUrl(courtId)} target="_blank" rel="noopener noreferrer" className="mb-2 inline-flex items-center gap-1.5 text-xs font-semibold text-accent-ink hover:underline">
                    <FileText size={13} /> Berita acara yang sudah diunggah (lihat)
                  </a>
                )}
                <FilePicker
                  accept=".pdf,.jpg,.jpeg,.png"
                  label={courtData?.minutes_file || minutesFile ? "Ganti file" : "Pilih file"}
                  disabled={submitting}
                  selectedName={minutesFile?.name}
                  onChange={(e) => {
                    setMinutesFile(e.target.files[0] || null);
                    setErrors((prev) => (prev.minutes_file ? { ...prev, minutes_file: undefined } : prev));
                  }}
                />
              </Field>
            </div>
          )}

          {(formData.status === "Rescheduled" || formData.status === "Cancelled") && (
            <div className="border-t border-line pt-5">
              <Field label={`Alasan (${statusLabel(formData.status)})`} required error={errors.reason} hint="Alasan yang jelas, misalnya majelis atau saksi berhalangan. Jika ada pihak yang tidak hadir, gunakan status Tidak Hadir.">
                <Textarea
                  name="reason"
                  rows={3}
                  value={formData.reason}
                  onChange={handleChange}
                  disabled={submitting}
                  error={!!errors.reason}
                  placeholder={formData.status === "Cancelled" ? "Tuliskan alasan sidang dibatalkan (misal: pelapor mencabut pengaduan)..." : "Tuliskan alasan sidang dijadwalkan ulang (misal: saksi berhalangan hadir)..."}
                />
              </Field>
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button onClick={() => (embedded ? onClose?.() : navigate(caseId ? `/cases/${caseId}/view` : "/cases"))} disabled={submitting}>
              Batal
            </Button>
            <Button type="submit" variant="primary" icon={Save} loading={submitting}>
              {submitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </Body>

      <ConfirmModal
        isOpen={askNext && !scheduleOpen}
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
        onClose={savedStatus === "Absent" ? goToCase : goToComplete}
      />

      {scheduleOpen && (
        <ScheduleDialog
          presetCase={{
            id: caseId,
            case_number: courtData?.case_number,
            reporter_name: courtData?.reporter_name,
            status: "In Progress",
            work_area_id: courtData?.work_area_id,
          }}
          onClose={goToCase}
          onSaved={goToCase}
        />
      )}
    </Outer>
  );
};

export default ResultForm;
