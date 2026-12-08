import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, FileText, CalendarClock, Paperclip, HandCoins } from "lucide-react";
import { updateComplaint, getFileUrl } from "../api";
import { fetchNextStepPath } from "../utils/caseSteps";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { useToast } from "../../../shared/hooks/useToast";
import { Button, Card, CardHeader, CardBody, Checkbox, Field, FieldError, FieldHint, Input, Select, Textarea } from "../../../ui";
import FileField from "./FileField";

const pad2 = (n) => String(n).padStart(2, "0");
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
};
const nowTimeStr = () => {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

const COMPLAINT_TYPES = ["Perdagangan Barang", "Pertanian dan Kehutanan", "Standar Mutu", "Jasa", "Iklan", "Klausula Baku", "Label", "Lain-lain"];
const RECEIPT_TYPES = ["Bon Pembelian", "Kwitansi", "Faktur", "Tanda Terima", "Lain-lain"];

const ComplaintForm = ({ id, complaintData, onRefresh, backTo }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    complaint_type: "",
    complaint_date: "",
    complaint_time: "",
    complaint_location: "",
    complaint_statement: "",
    complaint_receipt: "",
    complaint_witness: "",
    complaint_witness_relation: "",
    complaint_evidence: "",
  });

  // Kotak centang jenis kerugian (boleh dua-duanya)
  const [lossSelection, setLossSelection] = useState({ material: false, fisik: false });
  // Nilai kustom bila bukti lainnya memilih "Lain-lain"
  const [customEvidence, setCustomEvidence] = useState("");

  const [receiptFile, setReceiptFile] = useState(null);
  const [removeReceiptFile, setRemoveReceiptFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Bukti lainnya: bila dinyatakan ada (Ada / Lain-lain), berkasnya wajib diunggah.
  const [evidenceFile, setEvidenceFile] = useState(null);
  const [removeEvidenceFile, setRemoveEvidenceFile] = useState(false);
  const needsEvidenceFile = !!formData.complaint_evidence && formData.complaint_evidence !== "Tidak Ada";

  useEffect(() => {
    if (complaintData) {
      setFormData({
        complaint_type: complaintData.complaint_type || "",
        complaint_date: complaintData.complaint_date || "",
        complaint_time: complaintData.complaint_time || "",
        complaint_location: complaintData.complaint_location || "",
        complaint_statement: complaintData.complaint_statement || "",
        complaint_receipt: complaintData.complaint_receipt || "",
        complaint_witness: complaintData.complaint_witness || "",
        complaint_witness_relation: complaintData.complaint_witness_relation || "",
        complaint_evidence: complaintData.complaint_evidence || "",
      });

      // Teks kerugian dikembalikan ke bentuk kotak centang
      const currentLoss = complaintData.complaint_loss || "";
      setLossSelection({ material: currentLoss.includes("Material"), fisik: currentLoss.includes("Fisik") });

      // Bukti di luar "Ada" / "Tidak Ada" dianggap "Lain-lain" kustom
      if (complaintData.complaint_evidence && complaintData.complaint_evidence !== "Ada" && complaintData.complaint_evidence !== "Tidak Ada") {
        setFormData((prev) => ({ ...prev, complaint_evidence: "Lain-lain" }));
        setCustomEvidence(complaintData.complaint_evidence);
      }
    }
  }, [complaintData]);

  const clearError = (key) => setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    clearError(name);
  };

  const handleLossChange = (name, checked) => {
    setLossSelection((prev) => ({ ...prev, [name]: checked }));
    clearError("complaint_loss");
  };

  const pickFile = (setFile, setRemove, errorKey) => (e) => {
    if (e.target.files.length > 0) {
      setFile(e.target.files[0]);
      setRemove(false);
      clearError(errorKey);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.complaint_type) newErrors.complaint_type = "Tipe pengaduan wajib dipilih";
    if (!formData.complaint_location.trim()) newErrors.complaint_location = "Lokasi kejadian wajib diisi";
    if (!formData.complaint_date) newErrors.complaint_date = "Tanggal kejadian wajib diisi";
    else if (formData.complaint_date > todayStr()) newErrors.complaint_date = "Tanggal kejadian tidak boleh melewati hari ini";
    if (!formData.complaint_time) newErrors.complaint_time = "Waktu kejadian wajib diisi";
    else if (formData.complaint_date === todayStr() && formData.complaint_time.slice(0, 5) > nowTimeStr()) {
      newErrors.complaint_time = "Waktu kejadian tidak boleh melewati waktu sekarang";
    }
    if (!formData.complaint_receipt) newErrors.complaint_receipt = "Jenis nota/bon wajib dipilih";
    if (!formData.complaint_witness) newErrors.complaint_witness = "Wajib dipilih apakah ada saksi";
    if (formData.complaint_witness === "Ada" && !formData.complaint_witness_relation.trim()) {
      newErrors.complaint_witness_relation = "Hubungan saksi wajib diisi";
    }
    if (!formData.complaint_evidence) newErrors.complaint_evidence = "Wajib dipilih apakah ada bukti lainnya";
    if (formData.complaint_evidence === "Lain-lain" && !customEvidence.trim()) {
      newErrors.complaint_evidence_custom = "Detail bukti lainnya wajib diisi";
    }
    const willHaveReceiptFile = receiptFile || (complaintData?.complaint_receipt_file && !removeReceiptFile);
    if (!willHaveReceiptFile) newErrors.complaint_receipt_file = "Berkas nota/bon wajib diunggah";
    const willHaveEvidenceFile = evidenceFile || (complaintData?.complaint_evidence_file && !removeEvidenceFile);
    if (needsEvidenceFile && !willHaveEvidenceFile) newErrors.complaint_evidence_file = "Berkas bukti lainnya wajib diunggah";
    if (!lossSelection.material && !lossSelection.fisik) newErrors.complaint_loss = "Pilih minimal satu jenis kerugian";
    if (!formData.complaint_statement.trim()) newErrors.complaint_statement = "Rincian kerugian wajib diisi";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);

      const dataToSend = new FormData();
      Object.keys(formData).forEach((key) => dataToSend.append(key, formData[key]));

      // Nilai gabungan kerugian (Material / Fisik / keduanya)
      let calculatedLoss = "";
      if (lossSelection.material && lossSelection.fisik) calculatedLoss = "Material dan Fisik";
      else if (lossSelection.material) calculatedLoss = "Material";
      else if (lossSelection.fisik) calculatedLoss = "Fisik";
      dataToSend.set("complaint_loss", calculatedLoss);

      // Bukti lainnya bertipe kustom "Lain-lain"
      if (formData.complaint_evidence === "Lain-lain") dataToSend.set("complaint_evidence", customEvidence || "Lain-lain");

      // Berkas nota
      if (receiptFile) dataToSend.append("complaint_receipt_file", receiptFile);
      else if (removeReceiptFile) dataToSend.append("remove_complaint_receipt_file", "1");

      // Berkas bukti lainnya (hanya bila bukti dinyatakan ada; bila "Tidak Ada" server membuang berkas lama)
      if (needsEvidenceFile) {
        if (evidenceFile) dataToSend.append("complaint_evidence_file", evidenceFile);
        else if (removeEvidenceFile) dataToSend.append("remove_complaint_evidence_file", "1");
      }

      await updateComplaint(id, dataToSend);
      if (onRefresh) await onRefresh();

      toast.success("Pengaduan berhasil disimpan");
      navigate(await fetchNextStepPath(id));
    } catch (err) {
      toast.error("Gagal memperbarui pengaduan: " + err.message);
      setSubmitting(false);
    }
  };

  return (
    <>
      <LoadingOverlay show={submitting} title="Menyimpan informasi pengaduan..." message="Mohon tunggu, perubahan data sedang diproses." />

      <form onSubmit={handleSave} className="space-y-6" encType="multipart/form-data" noValidate>
        <Card>
          <CardHeader icon={FileText} title="Objek aduan" subtitle="Jenis barang atau jasa yang dipermasalahkan" />
          <CardBody className="grid gap-x-5 gap-y-4 md:grid-cols-2">
            <Field label="Tipe pengaduan" required error={errors.complaint_type} hint="Pilih jenis barang atau jasa yang Anda permasalahkan.">
              <Select name="complaint_type" value={formData.complaint_type} onChange={handleChange} disabled={submitting} error={!!errors.complaint_type}>
                <option value="">-- Pilih tipe pengaduan --</option>
                {COMPLAINT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Lokasi kejadian" required error={errors.complaint_location} hint="Tempat transaksi atau kejadian, misalnya nama toko dan kotanya.">
              <Input name="complaint_location" value={formData.complaint_location} onChange={handleChange} disabled={submitting} error={!!errors.complaint_location} placeholder="Contoh: Toko Sinar Jaya" />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={CalendarClock} title="Waktu kejadian" />
          <CardBody className="grid gap-x-5 gap-y-4 md:grid-cols-2">
            <Field label="Tanggal kejadian" required error={errors.complaint_date} hint="Tanggal Anda mengalami kerugian atau kejadian (tidak bisa tanggal yang belum terjadi).">
              <Input type="date" name="complaint_date" max={todayStr()} value={formData.complaint_date} onChange={handleChange} disabled={submitting} error={!!errors.complaint_date} />
            </Field>
            <Field label="Waktu kejadian" required error={errors.complaint_time} hint="Perkiraan jam kejadian.">
              <Input type="time" name="complaint_time" step="1" value={formData.complaint_time} onChange={handleChange} disabled={submitting} error={!!errors.complaint_time} />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={Paperclip} title="Bukti" subtitle="Nota/bon, saksi, dan bukti lainnya" />
          <CardBody className="space-y-5">
            <div className="grid gap-x-5 gap-y-5 md:grid-cols-2">
            <Field label="Jenis nota/bon" required error={errors.complaint_receipt} hint="Jenis bukti transaksi yang Anda miliki. Fotonya diunggah pada kolom berkas di bawah.">
              <Select name="complaint_receipt" value={formData.complaint_receipt} onChange={handleChange} disabled={submitting} error={!!errors.complaint_receipt}>
                <option value="">-- Pilih jenis nota/bon --</option>
                {RECEIPT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Apakah ada saksi?" required error={errors.complaint_witness} hint="Orang lain yang melihat atau mengetahui kejadian tersebut.">
              <Select name="complaint_witness" value={formData.complaint_witness} onChange={handleChange} disabled={submitting} error={!!errors.complaint_witness}>
                <option value="">-- Pilih ketersediaan saksi --</option>
                <option value="Ada">Ada</option>
                <option value="Tidak Ada">Tidak ada</option>
              </Select>
            </Field>
            {formData.complaint_witness === "Ada" && (
              <Field label="Hubungan dengan saksi" required error={errors.complaint_witness_relation} hint="Hubungan saksi dengan Anda, misalnya keluarga, teman, atau rekan kerja.">
                <Input name="complaint_witness_relation" value={formData.complaint_witness_relation} onChange={handleChange} disabled={submitting} error={!!errors.complaint_witness_relation} placeholder="Contoh: Teman kerja / saudara" />
              </Field>
            )}

            <div className="space-y-3">
              <Field label="Apakah ada bukti lainnya?" required error={errors.complaint_evidence} hint="Bukti selain nota, misalnya foto barang atau percakapan dengan penjual.">
                <Select name="complaint_evidence" value={formData.complaint_evidence} onChange={handleChange} disabled={submitting} error={!!errors.complaint_evidence}>
                  <option value="">-- Pilih ketersediaan bukti --</option>
                  <option value="Ada">Ada</option>
                  <option value="Tidak Ada">Tidak ada</option>
                  <option value="Lain-lain">Lain-lain (isi sendiri)</option>
                </Select>
              </Field>
              {formData.complaint_evidence === "Lain-lain" && (
                <Field error={errors.complaint_evidence_custom}>
                  <Input
                    value={customEvidence}
                    onChange={(e) => {
                      setCustomEvidence(e.target.value);
                      clearError("complaint_evidence_custom");
                    }}
                    disabled={submitting}
                    error={!!errors.complaint_evidence_custom}
                    placeholder="Masukkan detail bukti lainnya di sini..."
                  />
                </Field>
              )}
            </div>
            </div>
            <div className="grid items-start gap-x-5 gap-y-5 md:grid-cols-2">
            <FileField
              label="Berkas nota/bon"
              hint="Foto atau pindaian nota/bon. Format PDF, JPG, atau PNG, maksimal 5 MB."
              error={errors.complaint_receipt_file}
              file={receiptFile}
              onPick={pickFile(setReceiptFile, setRemoveReceiptFile, "complaint_receipt_file")}
              onClearPicked={() => setReceiptFile(null)}
              existingPath={complaintData?.complaint_receipt_file}
              existingUrl={getFileUrl(id, "complaint_receipt_file")}
              removing={removeReceiptFile}
              onRemoveExisting={() => {
                setReceiptFile(null);
                setRemoveReceiptFile(true);
              }}
              disabled={submitting}
            />

            {needsEvidenceFile && (
              <FileField
                label="Berkas bukti lainnya"
                hint="Foto atau dokumen bukti lainnya, misalnya foto barang atau tangkapan layar percakapan. Format PDF, JPG, atau PNG, maksimal 5 MB."
                error={errors.complaint_evidence_file}
                file={evidenceFile}
                onPick={pickFile(setEvidenceFile, setRemoveEvidenceFile, "complaint_evidence_file")}
                onClearPicked={() => setEvidenceFile(null)}
                existingPath={complaintData?.complaint_evidence_file}
                existingUrl={getFileUrl(id, "complaint_evidence_file")}
                removing={removeEvidenceFile}
                onRemoveExisting={() => {
                  setEvidenceFile(null);
                  setRemoveEvidenceFile(true);
                }}
                disabled={submitting}
              />
            )}
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={HandCoins} title="Kerugian" subtitle="Bentuk dan nilai kerugian yang Anda alami" />
          <CardBody className="space-y-5">
            <div>
              <p className="mb-2 text-sm font-medium text-ink">
                Bentuk kerugian yang diderita<span className="ml-0.5 text-bad">*</span>
              </p>
              <div className="flex flex-wrap gap-x-8 gap-y-2">
                <Checkbox label="Material (kerugian uang/barang)" checked={lossSelection.material} onChange={(e) => handleLossChange("material", e.target.checked)} disabled={submitting} />
                <Checkbox label="Fisik (kerugian kesehatan/tubuh)" checked={lossSelection.fisik} onChange={(e) => handleLossChange("fisik", e.target.checked)} disabled={submitting} />
              </div>
              <FieldHint>Boleh memilih keduanya jika mengalami kerugian materi dan fisik.</FieldHint>
              <FieldError>{errors.complaint_loss}</FieldError>
            </div>

            {/* Rincian kerugian: bentuk dan nilainya saja, bukan cerita kejadian (itu di langkah Kronologi) */}
            <Field
              label="Rincian kerugian"
              required
              error={errors.complaint_statement}
              hint="Tulis apa yang hilang atau rusak dan berapa nilainya, bukan cerita kejadiannya. Kronologi lengkap ditulis pada langkah berikutnya."
            >
              <Textarea
                name="complaint_statement"
                rows={4}
                value={formData.complaint_statement}
                onChange={handleChange}
                disabled={submitting}
                error={!!errors.complaint_statement}
                placeholder={
                  lossSelection.material && lossSelection.fisik
                    ? "Contoh:\nMaterial: uang Rp1.500.000 untuk 1 unit ponsel yang rusak.\nFisik: mual dan sakit perut, berobat ke puskesmas."
                    : lossSelection.fisik
                    ? "Contoh: Mengalami keracunan makanan, perlu rawat inap 2 hari."
                    : "Contoh: Uang Rp1.500.000 untuk pembelian 1 unit ponsel yang rusak dan tidak dapat dikembalikan."
                }
              />
            </Field>
          </CardBody>
        </Card>

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button onClick={() => navigate(backTo || `/cases/${id}/view`)} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" variant="primary" icon={Save} loading={submitting}>
            Simpan
          </Button>
        </div>
      </form>
    </>
  );
};

export default ComplaintForm;
