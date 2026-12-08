import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Save, User, UserCheck, MapPin, Paperclip } from "lucide-react";
import { updateReporter, getCities, getFileUrl } from "../api";
import { getProfile, updateProfile } from "../../account/api";
import { fetchNextStepPath } from "../utils/caseSteps";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { useToast } from "../../../shared/hooks/useToast";
import { useAuth } from "../../../shared/hooks/useAuth";
import { Button, Card, CardHeader, CardBody, Field, Input, Select, Textarea } from "../../../ui";
import FileField from "./FileField";
import SwitchCard from "./SwitchCard";

const ReporterForm = ({ id, reporterData, onRefresh, backTo }) => {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, permissions } = useAuth();
  // Pengguna biasa hanya boleh memakai email akunnya (terkunci); petugas dengan izin cases.update bebas mengisi.
  const canEditEmail = permissions.includes("cases.update");
  const lockedEmail = canEditEmail ? null : user?.email || "";
  const [errors, setErrors] = useState({});
  const [formData, setFormData] = useState({
    city_id: "",
    reporter_name: "",
    reporter_age: "",
    reporter_gender: "",
    reporter_address: "",
    reporter_email: "",
    reporter_phone: "",
    reporter_postal_code: "",
    reporter_nik: "",
  });

  const [cities, setCities] = useState([]);
  const [ktpFile, setKtpFile] = useState(null);
  const [contextualFile, setContextualFile] = useState(null);
  const [removeKtpFile, setRemoveKtpFile] = useState(false);
  const [removeContextualFile, setRemoveContextualFile] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [saveToProfile, setSaveToProfile] = useState(false);
  const [profileData, setProfileData] = useState(null);
  const [useProfileData, setUseProfileData] = useState(false);

  useEffect(() => {
    const fetchCities = async () => {
      try {
        setLoadingCities(true);
        const res = await getCities();
        setCities(Array.isArray(res) ? res : res?.data || []);
      } catch (err) {
        console.error("Gagal memuat data wilayah:", err);
      } finally {
        setLoadingCities(false);
      }
    };
    fetchCities();
  }, []);

  useEffect(() => {
    if (reporterData) {
      setFormData({
        city_id: reporterData.city_id || "",
        reporter_name: reporterData.reporter_name || "",
        reporter_age: reporterData.reporter_age || "",
        reporter_gender: reporterData.reporter_gender || "",
        reporter_address: reporterData.reporter_address || "",
        reporter_email: lockedEmail ?? (reporterData.reporter_email || ""),
        reporter_phone: reporterData.reporter_phone || "",
        reporter_postal_code: reporterData.reporter_postal_code || "",
        reporter_nik: reporterData.reporter_nik || "",
      });
    }
  }, [reporterData, lockedEmail]);

  // Data profil diambil sekali di awal dan dipakai bareng saklar "Gunakan data dari profil"
  useEffect(() => {
    getProfile()
      .then((res) => setProfileData(res?.data || null))
      .catch((err) => console.error("Gagal memuat data profil:", err));
  }, []);

  // Saklar default mati. Dinyalakan -> kolom terisi dari profil. Dimatikan lagi -> kolom yang tadi ditarik dikosongkan.
  const handleToggleProfileData = () => {
    setUseProfileData((prev) => {
      const next = !prev;

      if (next && profileData) {
        setFormData((f) => ({
          ...f,
          city_id: profileData.city_id || f.city_id,
          reporter_name: profileData.name || f.reporter_name,
          reporter_age: profileData.age || f.reporter_age,
          reporter_gender: profileData.gender || f.reporter_gender,
          reporter_address: profileData.address || f.reporter_address,
          reporter_email: lockedEmail ?? (profileData.email || f.reporter_email),
          reporter_phone: profileData.phone || f.reporter_phone,
          reporter_postal_code: profileData.postal_code || f.reporter_postal_code,
          reporter_nik: profileData.nik || f.reporter_nik,
        }));
      } else if (!next) {
        setFormData((f) => ({
          ...f,
          city_id: "",
          reporter_name: "",
          reporter_age: "",
          reporter_gender: "",
          reporter_address: "",
          reporter_email: lockedEmail ?? "",
          reporter_phone: "",
          reporter_postal_code: "",
          reporter_nik: "",
        }));
        setErrors({});
      }

      return next;
    });
  };

  // Toggle hanya ditampilkan bila profil punya isi yang berguna untuk ditarik.
  const hasUsableProfileData = !!(
    profileData &&
    (profileData.name || profileData.email || profileData.nik || profileData.age || profileData.gender || profileData.phone || profileData.address || profileData.postal_code || profileData.city_id)
  );

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const handleFileChange = (e, setFileState, errorKey, setRemoveState) => {
    if (e.target.files.length > 0) {
      setFileState(e.target.files[0]);
      // Berkas baru selalu menang: batalkan tanda "akan dihapus" bila ada.
      if (setRemoveState) setRemoveState(false);
      if (errorKey) setErrors((prev) => (prev[errorKey] ? { ...prev, [errorKey]: undefined } : prev));
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();

    // Dokumen pendukung (kontekstual) sengaja tidak dicek: itu satu-satunya kolom opsional di form ini.
    const newErrors = {};
    if (!formData.reporter_nik) newErrors.reporter_nik = "NIK pelapor wajib diisi";
    else if (!/^\d{16}$/.test(formData.reporter_nik)) newErrors.reporter_nik = "NIK pelapor harus 16 digit angka";
    if (!formData.reporter_name) newErrors.reporter_name = "Nama pelapor wajib diisi";
    if (!formData.reporter_age) newErrors.reporter_age = "Umur wajib diisi";
    if (!formData.reporter_gender) newErrors.reporter_gender = "Jenis kelamin wajib dipilih";
    if (!formData.reporter_email) newErrors.reporter_email = "Alamat email wajib diisi";
    if (!formData.reporter_phone) newErrors.reporter_phone = "No. telepon wajib diisi";
    else if (formData.reporter_phone.replace(/\D/g, "").length < 10) newErrors.reporter_phone = "No. telepon minimal 10 digit";
    if (!formData.reporter_postal_code) newErrors.reporter_postal_code = "Kode pos wajib diisi";
    if (!formData.city_id) newErrors.city_id = "Wilayah wajib dipilih";
    if (!formData.reporter_address) newErrors.reporter_address = "Alamat lengkap wajib diisi";
    if (!ktpFile && (removeKtpFile || !reporterData?.reporter_ktp_file)) newErrors.reporter_ktp_file = "Berkas KTP wajib diunggah";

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

      if (ktpFile) dataToSend.append("reporter_ktp_file", ktpFile);
      else if (removeKtpFile) dataToSend.append("remove_reporter_ktp_file", "1");

      if (contextualFile) dataToSend.append("reporter_contextual_file", contextualFile);
      else if (removeContextualFile) dataToSend.append("remove_reporter_contextual_file", "1");

      await updateReporter(id, dataToSend);

      // Simpan ke profil bersifat best-effort: bila gagal, penyimpanan data pelapor di atas tidak ikut gagal.
      if (saveToProfile) {
        try {
          await updateProfile({
            nik: formData.reporter_nik,
            age: formData.reporter_age,
            gender: formData.reporter_gender,
            phone: formData.reporter_phone,
            address: formData.reporter_address,
            postal_code: formData.reporter_postal_code,
            city_id: formData.city_id,
          });
        } catch (err) {
          console.error("Gagal menyimpan data ke profil:", err);
        }
      }

      if (onRefresh) await onRefresh();

      toast.success("Data pelapor berhasil disimpan");
      navigate(await fetchNextStepPath(id));
    } catch (err) {
      toast.error("Gagal memperbarui data pelapor: " + err.message);
      setSubmitting(false);
    }
  };

  return (
    <>
      <LoadingOverlay show={submitting} title="Mengunggah data pelapor..." message="Mohon tunggu, berkas dan data sedang disimpan." />

      <form onSubmit={handleSave} className="space-y-6" encType="multipart/form-data" noValidate>
        {hasUsableProfileData && (
          <SwitchCard
            icon={UserCheck}
            title="Gunakan data dari profil"
            description={`Isi otomatis dengan data akun Anda: ${profileData?.name || "-"}${profileData?.email ? ` (${profileData.email})` : ""}.`}
            checked={useProfileData}
            onChange={handleToggleProfileData}
            disabled={submitting}
          />
        )}

        <Card>
          <CardHeader icon={User} title="Identitas pelapor" subtitle="Sesuai dengan KTP" />
          <CardBody className="grid gap-x-5 gap-y-4 md:grid-cols-2">
            <Field label="NIK pelapor" required error={errors.reporter_nik} hint="16 digit angka sesuai KTP.">
              <Input name="reporter_nik" inputMode="numeric" maxLength={16} value={formData.reporter_nik} onChange={handleChange} disabled={submitting} error={!!errors.reporter_nik} placeholder="Contoh: 1234567890123456" />
            </Field>
            <Field label="Nama pelapor" required error={errors.reporter_name} hint="Nama lengkap sesuai KTP.">
              <Input name="reporter_name" value={formData.reporter_name} onChange={handleChange} disabled={submitting} error={!!errors.reporter_name} placeholder="Contoh: Budi Santoso" />
            </Field>
            <Field label="Umur" required error={errors.reporter_age} hint="Dalam tahun.">
              <Input type="number" name="reporter_age" value={formData.reporter_age} onChange={handleChange} disabled={submitting} error={!!errors.reporter_age} placeholder="Contoh: 21" />
            </Field>
            <Field label="Jenis kelamin" required error={errors.reporter_gender}>
              <Select name="reporter_gender" value={formData.reporter_gender} onChange={handleChange} disabled={submitting} error={!!errors.reporter_gender}>
                <option value="">Pilih jenis kelamin</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </Select>
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={MapPin} title="Kontak dan alamat" />
          <CardBody className="grid gap-x-5 gap-y-4 md:grid-cols-2">
            <Field
              label="Alamat email"
              required
              error={errors.reporter_email}
              hint={canEditEmail ? "Pemberitahuan perkembangan pengaduan dikirim ke email ini." : "Pemberitahuan dikirim ke email akun Anda dan tidak dapat diubah di sini."}
            >
              <Input
                type="email"
                name="reporter_email"
                value={lockedEmail ?? formData.reporter_email}
                onChange={handleChange}
                disabled={submitting}
                readOnly={!canEditEmail}
                error={!!errors.reporter_email}
                placeholder="nama@example.com"
                className={!canEditEmail ? "cursor-not-allowed bg-subtle text-muted" : ""}
              />
            </Field>
            <Field label="No. telepon" required error={errors.reporter_phone} hint="Nomor aktif yang bisa dihubungi (WhatsApp).">
              <Input name="reporter_phone" inputMode="numeric" value={formData.reporter_phone} onChange={handleChange} disabled={submitting} error={!!errors.reporter_phone} placeholder="082112345678" />
            </Field>
            <Field label="Wilayah" required error={errors.city_id} hint="Kabupaten/kota tempat tinggal Anda; menentukan kantor wilayah kerja (WKP) yang menangani.">
              <Select name="city_id" value={formData.city_id} onChange={handleChange} disabled={submitting || loadingCities} error={!!errors.city_id}>
                <option value="">{loadingCities ? "Memuat wilayah..." : "Pilih wilayah"}</option>
                {cities.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name || t.city_name || `Wilayah ${t.id}`}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Kode pos" required error={errors.reporter_postal_code} hint="Kode pos tempat tinggal Anda.">
              <Input name="reporter_postal_code" value={formData.reporter_postal_code} onChange={handleChange} disabled={submitting} error={!!errors.reporter_postal_code} placeholder="41235" />
            </Field>
            <Field label="Alamat lengkap" required error={errors.reporter_address} hint="Alamat tempat tinggal saat ini, lengkap dengan RT/RW dan kelurahan." className="md:col-span-2">
              <Textarea name="reporter_address" rows={3} value={formData.reporter_address} onChange={handleChange} disabled={submitting} error={!!errors.reporter_address} placeholder="Contoh: Jl. Merdeka No. 10, RT 01/RW 02, Kelurahan Sukamaju" />
            </Field>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={Paperclip} title="Berkas" subtitle="Format PDF, JPG, atau PNG, maksimal 5 MB" />
          <CardBody className="grid gap-x-5 gap-y-6 md:grid-cols-2">
            <FileField
              label="Berkas KTP"
              hint="Foto atau pindaian KTP."
              error={errors.reporter_ktp_file}
              file={ktpFile}
              onPick={(e) => handleFileChange(e, setKtpFile, "reporter_ktp_file", setRemoveKtpFile)}
              onClearPicked={() => setKtpFile(null)}
              existingPath={reporterData?.reporter_ktp_file}
              existingUrl={getFileUrl(id, "reporter_ktp_file")}
              removing={removeKtpFile}
              onRemoveExisting={() => {
                setKtpFile(null);
                setRemoveKtpFile(true);
              }}
              disabled={submitting}
              pickLabel="Pilih KTP"
              changeLabel="Ganti KTP"
            />
            <FileField
              label="Dokumen pendukung pelapor"
              optional
              description="Isi hanya jika Anda mengadu mewakili konsumen atau dalam keadaan khusus, misalnya surat kuasa, surat keterangan ahli waris, surat keterangan dokter, dokumen wali, atau paspor. Bukan untuk bukti pembelian atau foto barang; itu diunggah pada langkah Data Pengaduan."
              file={contextualFile}
              onPick={(e) => handleFileChange(e, setContextualFile, null, setRemoveContextualFile)}
              onClearPicked={() => setContextualFile(null)}
              existingPath={reporterData?.reporter_contextual_file}
              existingUrl={getFileUrl(id, "reporter_contextual_file")}
              removing={removeContextualFile}
              onRemoveExisting={() => {
                setContextualFile(null);
                setRemoveContextualFile(true);
              }}
              disabled={submitting}
            />
          </CardBody>
        </Card>

        <SwitchCard
          icon={Save}
          title="Simpan ke profil"
          description="Data pelapor ini disimpan di profil Anda supaya terisi otomatis pada pengaduan berikutnya."
          checked={saveToProfile}
          onChange={() => setSaveToProfile((prev) => !prev)}
          disabled={submitting}
        />

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button onClick={() => navigate(backTo || `/cases/${id}/view`)} disabled={submitting}>
            Batal
          </Button>
          <Button type="submit" variant="primary" icon={Save} loading={submitting}>
            {submitting ? "Menyimpan..." : "Simpan"}
          </Button>
        </div>
      </form>
    </>
  );
};

export default ReporterForm;
