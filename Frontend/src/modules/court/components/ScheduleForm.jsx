import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, CalendarClock } from "lucide-react";
import { schedule } from "../api";
import { useToast } from "../../../shared/hooks/useToast";
import PanelFields from "./PanelFields";
import DeadlineInfo from "./DeadlineInfo";
import { getOptions as getOfficerOptions } from "../../officer/api";
import { parseMembers, joinMembers, validateMembers, mergeOfficerOptions } from "../utils/panel";
import { Button, Card, CardHeader, CardBody, Field, Input } from "../../../ui";

const ScheduleForm = ({ courtId, courtData, embedded = false, onClose, onDone }) => {
  const navigate = useNavigate();
  const toast = useToast();

  const [formData, setFormData] = useState({ date: "", time: "", clerk_officer_id: "" });
  const [members, setMembers] = useState(["", "", ""]);
  const [officers, setOfficers] = useState([]);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // case_id dari courtData dipakai untuk navigasi balik
  const caseId = courtData?.case_id;

  useEffect(() => {
    if (courtData) {
      setFormData({ date: courtData.date || "", time: courtData.time || "", clerk_officer_id: courtData.clerk_officer_id || "" });
      setMembers(parseMembers(courtData.panel_officer_ids));
    }
  }, [courtData]);

  // Pilihan petugas sidang pada wilayah kerja pengaduan ini (master data Daftar Petugas).
  useEffect(() => {
    if (!courtData?.work_area_id) return;
    getOfficerOptions(courtData.work_area_id)
      .then((res) => setOfficers(res.data || []))
      .catch(() => setOfficers([]));
  }, [courtData?.work_area_id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const backTo = caseId ? `/cases/${caseId}/view` : "/cases";

  const handleSave = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.date) newErrors.date = "Tanggal sidang wajib diisi";
    if (!formData.time) newErrors.time = "Waktu sidang wajib diisi";

    const panelError = validateMembers(members);
    if (panelError) newErrors.panel_members = panelError;

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);

      // Payload dengan format sesuai struktur data API backend
      const payload = {
        date: formData.date,
        time: formData.time.length === 5 ? `${formData.time}:00` : formData.time,
        panel_officer_ids: joinMembers(members),
        clerk_officer_id: formData.clerk_officer_id || null,
      };

      const res = await schedule(courtId, payload);
      toast.success("Jadwal persidangan berhasil diperbarui");
      if (res?.data?.deadline_warning) toast.warning(res.data.deadline_warning);
      if (embedded) {
        onDone?.();
        onClose?.();
      } else navigate(backTo);
    } catch (err) {
      toast.error("Gagal memperbarui jadwal persidangan: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const Outer = embedded ? "div" : Card;
  const Body = embedded ? "div" : CardBody;

  return (
    <Outer>
      {!embedded && <CardHeader icon={CalendarClock} title="Formulir alokasi jadwal" subtitle="Tentukan tanggal, waktu, majelis, dan panitera" />}
      <Body>
        <form onSubmit={handleSave} className="space-y-5" noValidate>
          <DeadlineInfo receivedAt={courtData?.case_submitted_at || courtData?.case_verified_at} isFirstHearing={Number(courtData?.session_number) === 1} date={formData.date} />
          <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
            <Field label="Tanggal sidang" required error={errors.date} hint="Tanggal persidangan yang baru; tidak boleh sebelum hari ini.">
              <Input type="date" name="date" value={formData.date} onChange={handleChange} disabled={submitting} error={!!errors.date} />
            </Field>
            <Field label="Waktu mulai" required error={errors.time} hint="Jam mulai persidangan yang baru.">
              <Input type="time" name="time" value={formData.time} onChange={handleChange} disabled={submitting} error={!!errors.time} />
            </Field>

            <PanelFields
              members={members}
              onMembersChange={(next) => {
                setMembers(next);
                setErrors((prev) => (prev.panel_members ? { ...prev, panel_members: undefined } : prev));
              }}
              clerk={formData.clerk_officer_id}
              onClerkChange={(value) => setFormData((prev) => ({ ...prev, clerk_officer_id: value }))}
              error={errors.panel_members}
              disabled={submitting}
              officers={mergeOfficerOptions(officers, courtData?.officers)}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button onClick={() => (embedded ? onClose?.() : navigate(backTo))} disabled={submitting}>
              Batal
            </Button>
            <Button type="submit" variant="primary" icon={Save} loading={submitting}>
              {submitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </Body>
    </Outer>
  );
};

export default ScheduleForm;
