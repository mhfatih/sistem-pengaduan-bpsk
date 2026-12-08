import React, { useEffect, useState } from "react";
import { IdCard, Save, Pencil } from "lucide-react";
import ChangeEmailDialog from "./ChangeEmailDialog";
import { getProfile, updateProfile, getCities } from "../api";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { useAuth } from "../../../shared/hooks/useAuth";
import { Alert, Button, Card, CardHeader, CardBody, Field, Input, Select, Textarea, PageLoading } from "../../../ui";

const PersonalInfoForm = () => {
  const { refetch: refetchAuth } = useAuth();
  const [formData, setFormData] = useState({
    name: "",
    nik: "",
    age: "",
    gender: "",
    phone: "",
    address: "",
    postal_code: "",
    city_id: "",
  });

  const [email, setEmail] = useState("");
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const loadData = async () => {
    try {
      setLoading(true);
      const [profileRes, citiesRes] = await Promise.all([getProfile(), getCities().catch(() => ({ data: [] }))]);

      const profile = profileRes?.data || {};
      setEmail(profile.email || "");
      setFormData({
        name: profile.name || "",
        nik: profile.nik || "",
        age: profile.age || "",
        gender: profile.gender || "",
        phone: profile.phone || "",
        address: profile.address || "",
        postal_code: profile.postal_code || "",
        city_id: profile.city_id || "",
      });
      setCities(Array.isArray(citiesRes) ? citiesRes : citiesRes?.data || []);
    } catch (err) {
      setErrorMessage("Gagal mengambil data profil: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!formData.name.trim()) {
      setErrorMessage("Nama lengkap wajib diisi");
      return;
    }
    if (formData.phone && formData.phone.replace(/\D/g, "").length < 10) {
      setErrorMessage("No. telepon minimal 10 digit");
      return;
    }

    try {
      setSubmitting(true);
      await updateProfile(formData);
      // Nama di sidebar/header dibaca dari sesi auth, bukan dari form ini: tanpa refetch, perubahan belum terlihat.
      await refetchAuth();
      setSuccessMessage("Informasi pribadi berhasil disimpan.");
    } catch (err) {
      setErrorMessage("Gagal menyimpan informasi pribadi: " + err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <PageLoading text="Memuat data profil..." />;

  return (
    <>
      <LoadingOverlay show={submitting} title="Menyimpan informasi pribadi..." message="Mohon tunggu sebentar, data profil Anda sedang diperbarui." />

      <Card>
        <CardHeader icon={IdCard} title="Informasi pribadi" subtitle="Dipakai untuk mengisi data pelapor saat membuat pengaduan" />
        <CardBody>
          <form onSubmit={handleSave} className="space-y-5" noValidate>
            {errorMessage && <Alert tone="bad">{errorMessage}</Alert>}
            {successMessage && <Alert tone="ok">{successMessage}</Alert>}

            <div className="grid gap-x-5 gap-y-4 md:grid-cols-2">
              <Field label="Nama lengkap" required hint="Nama lengkap sesuai KTP.">
                <Input name="name" value={formData.name} onChange={handleChange} disabled={submitting} placeholder="Contoh: Fatih" />
              </Field>

              <Field label="Email" hint="Email untuk masuk dan menerima pemberitahuan. Penggantian perlu kode OTP.">
                <div className="flex gap-2">
                  <Input type="email" value={email} disabled className="min-w-0" readOnly />
                  <Button icon={Pencil} onClick={() => setEmailDialogOpen(true)} className="h-10 shrink-0">
                    Ubah
                  </Button>
                </div>
              </Field>

              <Field label="NIK" hint="16 digit angka sesuai KTP.">
                <Input name="nik" value={formData.nik} onChange={handleChange} disabled={submitting} placeholder="Contoh: 1234567890123456" />
              </Field>

              <Field label="Umur" hint="Dalam tahun.">
                <Input type="number" name="age" value={formData.age} onChange={handleChange} disabled={submitting} placeholder="Contoh: 21" />
              </Field>

              <Field label="Jenis kelamin">
                <Select name="gender" value={formData.gender} onChange={handleChange} disabled={submitting}>
                  <option value="">Pilih jenis kelamin</option>
                  <option value="Laki-laki">Laki-laki</option>
                  <option value="Perempuan">Perempuan</option>
                </Select>
              </Field>

              <Field label="No. telepon" hint="Nomor aktif yang bisa dihubungi (WhatsApp).">
                <Input inputMode="numeric" name="phone" value={formData.phone} onChange={handleChange} disabled={submitting} placeholder="082112345678" />
              </Field>

              <Field label="Kode pos" hint="Kode pos tempat tinggal Anda.">
                <Input name="postal_code" value={formData.postal_code} onChange={handleChange} disabled={submitting} placeholder="41235" />
              </Field>

              <Field label="Wilayah">
                <Select name="city_id" value={formData.city_id} onChange={handleChange} disabled={submitting}>
                  <option value="">Pilih wilayah</option>
                  {cities.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Alamat lengkap" hint="Alamat tempat tinggal saat ini, lengkap dengan RT/RW dan kelurahan." className="md:col-span-2">
                <Textarea name="address" rows={3} value={formData.address} onChange={handleChange} disabled={submitting} placeholder="Perumahan Cilegon..." />
              </Field>
            </div>

            <p className="text-xs text-muted">Informasi ini akan otomatis mengisi formulir data pelapor saat membuat pengaduan baru.</p>

            <div className="flex justify-end border-t border-line pt-4">
              <Button type="submit" variant="primary" icon={Save} loading={submitting}>
                {submitting ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>

      {emailDialogOpen && (
        <ChangeEmailDialog
          currentEmail={email}
          onClose={() => setEmailDialogOpen(false)}
          onChanged={async (newEmail) => {
            setEmail(newEmail);
            setEmailDialogOpen(false);
            await refetchAuth();
          }}
        />
      )}
    </>
  );
};

export default PersonalInfoForm;
