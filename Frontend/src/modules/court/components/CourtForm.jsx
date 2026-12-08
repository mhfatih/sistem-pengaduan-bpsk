import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Save } from "lucide-react";
import * as api from "../api";
import { useToast } from "../../../shared/hooks/useToast";
import PanelFields from "./PanelFields";
import { getOptions as getOfficerOptions } from "../../officer/api";
import AttendanceFields from "./AttendanceFields";
import { parseMembers, joinMembers, validateMembers, mergeOfficerOptions } from "../utils/panel";
import { Button, Card, CardBody, Field, Input, Select, Textarea } from "../../../ui";

const CourtForm = ({ courtId, courtData, onRefresh, embedded = false, onClose }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);

  // State form internal sesuai payload API
  const [formData, setFormData] = useState({
    status: "Draft",
    date: "",
    time: "",
    settlement_method: "",
    court_result: "",
    reason: "",
    clerk_officer_id: "",
    reporter_present: "",
    reported_present: "",
  });
  const [members, setMembers] = useState(["", "", ""]);
  const [officers, setOfficers] = useState([]);
  const [panelError, setPanelError] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (courtData) {
      setFormData({
        status: courtData.status || "Draft",
        date: courtData.date || "",
        time: courtData.time || "",
        settlement_method: courtData.settlement_method || courtData.case_settlement_method || "",
        court_result: courtData.court_result || "",
        reason: courtData.reason || "",
        clerk_officer_id: courtData.clerk_officer_id || "",
        reporter_present: courtData.reporter_present == null ? "" : String(!!Number(courtData.reporter_present)),
        reported_present: courtData.reported_present == null ? "" : String(!!Number(courtData.reported_present)),
      });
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
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
    setFormData((prev) => {
      const updated = { ...prev, [name]: value };

      // Kolom kondisional dikosongkan otomatis bila status diubah ke luar sasarannya
      if (name === "status") {
        const normalizedStatus = value.toLowerCase();
        if (normalizedStatus !== "completed") {
          updated.settlement_method = "";
          updated.court_result = "";
        }
        if (normalizedStatus !== "rescheduled" && normalizedStatus !== "cancelled" && normalizedStatus !== "absent") {
          updated.reason = "";
        }
      }
      return updated;
    });
  };

  const goBack = () => (onClose ? onClose() : courtData?.case_id ? navigate(`/cases/${courtData.case_id}/view`) : navigate(-1));

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validasi sama dengan form jadwal dan form hasil sidang (juga dicek di server).
    const newErrors = {};
    const memberError = validateMembers(members);
    setPanelError(memberError);
    const needsAttendance = ["completed", "absent"].includes(formData.status.toLowerCase());
    if (needsAttendance) {
      if (!formData.reporter_present) newErrors.reporter_present = "Kehadiran pelapor wajib dicatat";
      if (!formData.reported_present) newErrors.reported_present = "Kehadiran terlapor wajib dicatat";
    }
    if (formData.status.toLowerCase() === "absent" && formData.reporter_present === "true" && formData.reported_present === "true") {
      newErrors.reporter_present = "Status Tidak Hadir dipakai bila ada pihak yang tidak hadir";
    }
    if (memberError || Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);

      // Bersihkan data sebelum dikirim ke API bila kosong (null)
      const status = formData.status.toLowerCase();
      const payload = {
        status: formData.status,
        date: formData.date || null,
        time: formData.time || null,
        settlement_method: status === "completed" ? formData.settlement_method || null : null,
        court_result: status === "completed" ? formData.court_result || null : null,
        reason: ["rescheduled", "cancelled", "absent"].includes(status) ? formData.reason || null : null,
        panel_officer_ids: joinMembers(members),
        clerk_officer_id: formData.clerk_officer_id || null,
        reporter_present: formData.reporter_present === "" ? null : formData.reporter_present === "true",
        reported_present: formData.reported_present === "" ? null : formData.reported_present === "true",
      };

      await api.update(courtId, payload);
      toast.success("Data sidang berhasil diperbarui");
      if (onRefresh) onRefresh();

      // Alihkan kembali ke halaman detail pengaduan terkait
      goBack();
    } catch (err) {
      console.error(err);
      toast.error("Gagal memperbarui data sidang: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const currentStatus = formData.status?.toLowerCase();

  const Outer = embedded ? "div" : Card;
  const Body = embedded ? "div" : CardBody;

  return (
    <Outer>
      <Body>
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
            <Field label="Status sidang" required hint="Status terkini persidangan ini.">
              <Select name="status" value={formData.status} onChange={handleChange} required>
                <option value="Draft">Draf</option>
                <option value="Scheduled">Terjadwal</option>
                <option value="Rescheduled">Dijadwalkan ulang</option>
                <option value="Absent">Tidak hadir</option>
                <option value="Cancelled">Dibatalkan</option>
                <option value="Completed">Selesai</option>
              </Select>
            </Field>

            <Field label="Tanggal sidang" hint="Tanggal pelaksanaan sidang.">
              <Input type="date" name="date" value={formData.date} onChange={handleChange} />
            </Field>

            <Field label="Waktu sidang" hint="Jam mulai sidang.">
              <Input type="time" name="time" step="1" value={formData.time} onChange={handleChange} />
            </Field>

            <PanelFields
              members={members}
              onMembersChange={(next) => {
                setMembers(next);
                setPanelError(null);
              }}
              clerk={formData.clerk_officer_id}
              onClerkChange={(value) => setFormData((prev) => ({ ...prev, clerk_officer_id: value }))}
              error={panelError}
              disabled={submitting}
              officers={mergeOfficerOptions(officers, courtData?.officers)}
            />

            {/* Kehadiran (sidang selesai atau tidak dihadiri) */}
            {(currentStatus === "completed" || currentStatus === "absent") && <AttendanceFields values={formData} onChange={handleChange} errors={errors} disabled={submitting} />}

            {/* Alasan (ditunda atau dibatalkan) */}
            {(currentStatus === "rescheduled" || currentStatus === "cancelled") && (
              <Field label="Alasan perubahan / pembatalan" required className="md:col-span-2">
                <Textarea name="reason" rows={3} value={formData.reason} onChange={handleChange} placeholder="Tulis alasan kendala sidang di sini..." required />
              </Field>
            )}

            {currentStatus === "completed" && (
              <>
                <Field label="Metode penyelesaian" required hint="Cara penyelesaian sengketa yang dipilih para pihak." className="md:col-span-2">
                  <Select name="settlement_method" value={formData.settlement_method} onChange={handleChange} required disabled={!!courtData?.case_settlement_method}>
                    <option value="">-- Pilih metode --</option>
                    <option value="Arbitrase">Arbitrase</option>
                    <option value="Konsiliasi">Konsiliasi</option>
                    <option value="Mediasi">Mediasi</option>
                  </Select>
                </Field>
                <Field label="Hasil akhir sidang" required hint="Ringkasan kesepakatan atau putusan majelis pada sidang ini." className="md:col-span-2">
                  <Textarea name="court_result" rows={4} value={formData.court_result} onChange={handleChange} placeholder="Deskripsikan hasil keputusan musyawarah sidang..." required />
                </Field>
              </>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-line pt-4">
            <Button onClick={goBack}>Batal</Button>
            <Button type="submit" variant="primary" icon={Save} loading={submitting}>
              Simpan
            </Button>
          </div>
        </form>
      </Body>
    </Outer>
  );
};

export default CourtForm;
