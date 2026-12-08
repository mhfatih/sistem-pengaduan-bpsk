import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, ShieldCheck } from "lucide-react";
import { verifyCase } from "../api";
import { useToast } from "../../../shared/hooks/useToast";
import { Alert, Button, Card, CardHeader, CardBody, Field, Select, Textarea } from "../../../ui";

const VerifyForm = ({ caseId }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [formData, setFormData] = useState({ status: "", rejected_reason: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.status) newErrors.status = "Silakan pilih status verifikasi";
    if (formData.status === "Rejected" && !formData.rejected_reason.trim()) newErrors.rejected_reason = "Alasan penolakan wajib diisi";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    // Payload dinamis sesuai kontrak backend
    const payload = { status: formData.status };
    if (formData.status === "Rejected") payload.rejected_reason = formData.rejected_reason;

    try {
      setSubmitting(true);
      await verifyCase(caseId, payload);
      toast.success(`Pengaduan berhasil diverifikasi dengan status: ${formData.status}`);
      navigate("/cases");
    } catch (err) {
      toast.error("Gagal melakukan verifikasi pengaduan: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader icon={ShieldCheck} title="Formulir verifikasi perkara" subtitle="Tetapkan hasil peninjauan kelayakan berkas" />
      <CardBody>
        <form onSubmit={handleSave} className="space-y-5" noValidate>
          <Field label="Status verifikasi" required error={errors.status} hint="Pilih Disetujui jika berkas lengkap dan sah. Pilih Ditolak jika ada yang kurang atau tidak sesuai.">
            <Select name="status" value={formData.status} onChange={handleChange} disabled={submitting} error={!!errors.status}>
              <option value="">-- Pilih status kelayakan berkas --</option>
              <option value="Approved">Disetujui (berkas diterima dan valid)</option>
              <option value="Rejected">Ditolak (berkas ditolak / tidak lengkap)</option>
            </Select>
          </Field>

          {formData.status === "Approved" && (
            <Alert tone="warn" title="Informasi">
              Nomor registrasi perkara akan dibuat otomatis secara resmi oleh sistem setelah Anda menyimpan status peninjauan ini.
            </Alert>
          )}

          {formData.status === "Rejected" && (
            <Field label="Alasan penolakan berkas" required error={errors.rejected_reason} hint="Jelaskan bagian yang kurang atau salah agar pelapor bisa memperbaikinya.">
              <Textarea name="rejected_reason" rows={3} value={formData.rejected_reason} onChange={handleChange} disabled={submitting} error={!!errors.rejected_reason} placeholder="Tuliskan alasan penolakan secara mendetail (misal: bukti berkas tidak lengkap)..." />
            </Field>
          )}

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button onClick={() => navigate(`/cases/${caseId}/view`)} disabled={submitting}>
              Batal
            </Button>
            <Button type="submit" variant="primary" icon={Save} loading={submitting}>
              {submitting ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
};

export default VerifyForm;
