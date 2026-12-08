import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, ShieldAlert } from "lucide-react";
import { completeCase } from "../api";
import { useToast } from "../../../shared/hooks/useToast";
import { DECISION_OPTIONS, DECISIONS_WITH_LOSS } from "../../../shared/utils/decisionLabel";
import { Button, Card, CardHeader, CardBody, Field, Input, Select } from "../../../ui";
import FilePicker from "../../../ui/FilePicker";

const CompleteForm = ({ caseId }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [decision, setDecision] = useState("");
  const [lossAmount, setLossAmount] = useState("");
  const [courtFile, setCourtFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const handleLossAmountChange = (e) => {
    setLossAmount(e.target.value.replace(/\D/g, ""));
    setErrors((prev) => (prev.lossAmount ? { ...prev, lossAmount: undefined } : prev));
  };

  const formattedLossAmount = lossAmount ? new Intl.NumberFormat("id-ID").format(Number(lossAmount)) : "";
  const lossRequired = DECISIONS_WITH_LOSS.includes(decision);

  const handleDecisionChange = (e) => {
    setDecision(e.target.value);
    setErrors((prev) => ({ ...prev, decision: undefined, lossAmount: undefined }));
  };

  const handleFileChange = (e) => {
    if (e.target.files.length > 0) {
      setCourtFile(e.target.files[0]);
      setErrors((prev) => (prev.courtFile ? { ...prev, courtFile: undefined } : prev));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!decision) newErrors.decision = "Hasil putusan wajib dipilih";
    if (lossRequired && !lossAmount) newErrors.lossAmount = "Jumlah kerugian wajib diisi";
    if (!courtFile) newErrors.courtFile = "Berkas putusan persidangan wajib diunggah";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);

      // FormData karena ada berkas (court_file)
      const dataToSend = new FormData();
      dataToSend.append("decision", decision);
      dataToSend.append("loss_amount", lossAmount);
      dataToSend.append("court_file", courtFile);

      await completeCase(caseId, dataToSend);
      toast.success("Pengaduan berhasil diselesaikan secara permanen");

      // Setelah selesai, kembali ke Detail Pengaduan (yang memuat ulang datanya sendiri)
      navigate(`/cases/${caseId}/view`);
    } catch (err) {
      toast.error("Gagal menyelesaikan berkas pengaduan: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader icon={ShieldAlert} title="Formulir penyelesaian pengaduan" subtitle="Tutup berkas dengan melampirkan hasil putusan akhir" />
      <CardBody>
        <form onSubmit={handleSave} className="space-y-5" encType="multipart/form-data" noValidate>
          <Field label="Hasil putusan" required error={errors.decision} hint="Hasil akhir sidang sesuai putusan majelis.">
            <Select name="decision" value={decision} onChange={handleDecisionChange} disabled={submitting} error={!!errors.decision}>
              <option value="">-- Pilih hasil putusan --</option>
              {DECISION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label={`Total jumlah kerugian (rupiah)${!lossRequired && decision ? " - opsional" : ""}`}
            required={lossRequired}
            error={errors.lossAmount}
            hint="Total kerugian dalam rupiah, angka saja. Nilainya dipakai pada statistik dashboard."
          >
            <Input inputMode="numeric" name="loss_amount" value={formattedLossAmount} onChange={handleLossAmountChange} disabled={submitting} error={!!errors.lossAmount} placeholder="Contoh: 10.000.000" />
          </Field>

          <Field label="Berkas putusan persidangan" required error={errors.courtFile} hint="Salinan putusan. Format PDF, JPG, atau PNG, maksimal 5 MB.">
            <FilePicker accept=".pdf,.jpg,.jpeg,.png" onChange={handleFileChange} disabled={submitting} selectedName={courtFile?.name} />
          </Field>

          <div className="flex justify-end gap-2 border-t border-line pt-4">
            <Button onClick={() => navigate(`/cases/${caseId}/view`)} disabled={submitting}>
              Batal
            </Button>
            <Button type="submit" variant="primary" icon={Save} loading={submitting}>
              {submitting ? "Menyimpan..." : "Selesaikan pengaduan"}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
};

export default CompleteForm;
