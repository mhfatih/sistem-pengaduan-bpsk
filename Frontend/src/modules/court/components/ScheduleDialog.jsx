import React, { useEffect, useState } from "react";
import { Save, Gavel, Loader2 } from "lucide-react";
import * as api from "../api";
import FormModal from "../../../shared/components/FormModal";
import PanelFields from "./PanelFields";
import DeadlineInfo from "./DeadlineInfo";
import { useToast } from "../../../shared/hooks/useToast";
import { statusLabel } from "../../../shared/utils/statusLabel";
import { formatShortDate } from "../../../shared/utils/dateFormat";
import { addWorkingDays, toDayString, SECOND_HEARING_WORKING_DAYS } from "../../../shared/utils/workingDays";
import { getOptions as getOfficerOptions } from "../../officer/api";
import { parseMembers, joinMembers, validateMembers } from "../utils/panel";
import { Alert, Button, Field, Input, Select } from "../../../ui";

const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

// Popup tambah persidangan; sidang langsung Terjadwal, pengaduan Disetujui otomatis jadi Diproses
const ScheduleDialog = ({ onClose, onSaved, presetCase = null }) => {
  const toast = useToast();
  const [cases, setCases] = useState(presetCase ? [presetCase] : []);
  const [loadingCases, setLoadingCases] = useState(!presetCase);
  const [caseId, setCaseId] = useState(presetCase?.id || "");
  const [form, setForm] = useState({ date: "", time: "", clerk_officer_id: "" });
  const [members, setMembers] = useState(["", "", ""]);
  const [lastSession, setLastSession] = useState(null);
  const [officers, setOfficers] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const selectedCase = cases.find((c) => c.id === caseId);

  useEffect(() => {
    if (presetCase) return;
    api
      .getCases("Approved,In Progress", 1, 100)
      .then((res) => setCases(res.data || []))
      .catch(() => toast.error("Gagal mengambil daftar pengaduan"))
      .finally(() => setLoadingCases(false));
  }, [toast, presetCase]);

  // Setelah pengaduan dipilih: ambil petugas wilayahnya, dan isi majelis/panitera dari sidang sebelumnya (bila ada).
  useEffect(() => {
    if (!caseId) return;
    let active = true;
    setOfficers([]);
    setLastSession(null);
    if (selectedCase?.work_area_id) {
      getOfficerOptions(selectedCase.work_area_id)
        .then((res) => active && setOfficers(res.data || []))
        .catch(() => active && setOfficers([]));
    }
    api
      .getAll(1, 50, { caseId })
      .then((res) => {
        if (!active) return;
        setLastSession([...(res.data || [])].sort((a, b) => (b.session_number || 0) - (a.session_number || 0))[0] || null);
        const previous = (res.data || []).filter((c) => (c.panel_officer_ids || []).some(Boolean)).sort((a, b) => (b.session_number || 0) - (a.session_number || 0))[0];
        setMembers(parseMembers(previous?.panel_officer_ids));
        setForm((prev) => ({ ...prev, clerk_officer_id: previous?.clerk_officer_id || "" }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [caseId, selectedCase?.work_area_id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const next = {};
    if (!caseId) next.case_id = "Pilih nomor pengaduan terlebih dahulu";
    if (!form.date) next.date = "Tanggal sidang wajib diisi";
    else if (form.date < todayStr()) next.date = "Tanggal sidang tidak boleh sebelum hari ini";
    if (!form.time) next.time = "Waktu sidang wajib diisi";
    const panelError = validateMembers(members);
    if (panelError) next.panel_members = panelError;
    if (Object.keys(next).length > 0) {
      setErrors(next);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);
      const res = await api.create({
        case_id: caseId,
        date: form.date,
        time: form.time.length === 5 ? `${form.time}:00` : form.time,
        panel_officer_ids: joinMembers(members),
        clerk_officer_id: form.clerk_officer_id || null,
      });
      toast.success("Jadwal sidang berhasil ditambahkan");
      if (res?.data?.deadline_warning) toast.warning(res.data.deadline_warning);
      onSaved();
    } catch (err) {
      toast.error("Gagal menambahkan persidangan: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <FormModal title="Tambah Persidangan" icon={Gavel} moduleCode="courts" onClose={onClose} size="lg">
      <Alert tone="info">Pilih pengaduan yang sudah disetujui, lalu tentukan tanggal, jam, majelis, dan panitera. Persidangan pertama mengubah status pengaduan menjadi Diproses.</Alert>

      <form onSubmit={handleSave} className="space-y-5" noValidate>
        <Field label="Nomor pengaduan" required error={errors.case_id} hint="Hanya pengaduan berstatus Disetujui atau Diproses yang bisa dijadwalkan.">
          {loadingCases ? (
            <div className="flex items-center gap-2 rounded-control border border-line bg-subtle p-3 text-sm text-muted">
              <Loader2 size={16} className="animate-spin" /> Memuat daftar pengaduan...
            </div>
          ) : (
            <Select
              value={caseId}
              onChange={(e) => {
                setCaseId(e.target.value);
                setErrors((prev) => ({ ...prev, case_id: undefined }));
              }}
              disabled={submitting || !!presetCase}
              error={!!errors.case_id}
            >
              <option value="">-- Pilih nomor pengaduan --</option>
              {cases.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.case_number} - {c.reporter_name || "Tanpa nama"} ({statusLabel(c.status)})
                </option>
              ))}
            </Select>
          )}
        </Field>
        {!loadingCases && cases.length === 0 && <p className="-mt-3 text-xs italic text-warn">Tidak ada pengaduan berstatus Disetujui atau Diproses yang tersedia.</p>}
        {lastSession?.status === "Absent" && lastSession.date && (
          <Alert tone="warn">
            Sidang ke-{lastSession.session_number} tidak dihadiri. Sidang berikutnya (kesempatan terakhir) paling lambat {SECOND_HEARING_WORKING_DAYS} hari kerja setelahnya, yaitu{" "}
            {formatShortDate(toDayString(addWorkingDays(lastSession.date, SECOND_HEARING_WORKING_DAYS)))} (Pasal 36 Kepmenperindag 350/MPP/Kep/12/2001). Majelis perlu mengirim surat panggilan baru kepada para pihak.
          </Alert>
        )}
        {selectedCase && !loadingCases && <DeadlineInfo receivedAt={selectedCase.submitted_at || selectedCase.verified_at} isFirstHearing={!lastSession} date={form.date} />}
        {selectedCase?.status === "Approved" && <p className="-mt-3 text-xs text-muted">Status pengaduan akan berubah menjadi Diproses setelah jadwal ini disimpan.</p>}

        <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
          <Field label="Tanggal sidang" required error={errors.date} hint="Tanggal persidangan; tidak boleh sebelum hari ini.">
            <Input type="date" name="date" min={todayStr()} value={form.date} onChange={handleChange} disabled={submitting} error={!!errors.date} />
          </Field>
          <Field label="Waktu mulai" required error={errors.time} hint="Jam mulai persidangan.">
            <Input type="time" name="time" value={form.time} onChange={handleChange} disabled={submitting} error={!!errors.time} />
          </Field>

          <PanelFields
            members={members}
            onMembersChange={(nextMembers) => {
              setMembers(nextMembers);
              setErrors((prev) => (prev.panel_members ? { ...prev, panel_members: undefined } : prev));
            }}
            clerk={form.clerk_officer_id}
            onClerkChange={(value) => setForm((prev) => ({ ...prev, clerk_officer_id: value }))}
            error={errors.panel_members}
            disabled={submitting}
            officers={officers}
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button onClick={onClose} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" variant="primary" icon={Save} loading={submitting}>
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </form>
    </FormModal>
  );
};

export default ScheduleDialog;
