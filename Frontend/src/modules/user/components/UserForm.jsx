import React, { useEffect, useState } from "react";
import { update, create } from "../api";
import { useToast } from "../../../shared/hooks/useToast";
import { Field, Input, Button, Card, CardHeader, CardBody } from "../../../ui";
import { FormShell } from "../../../ui/crud";
import { User, Save } from "lucide-react";

const UserForm = ({ userId, userData, onRefresh, isCreate = false, onSuccess, onCancel }) => {
  const toast = useToast();
  const [formData, setFormData] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  // Isi form dari data pengguna saat mode ubah (password selalu dikosongkan demi keamanan)
  useEffect(() => {
    if (!isCreate && userData) {
      setFormData({ name: userData.name || "", email: userData.email || "", password: "" });
    }
  }, [userData, isCreate]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => (prev[name] ? { ...prev, [name]: undefined } : prev));
  };

  const handleSave = async (e) => {
    e.preventDefault();

    const newErrors = {};
    if (!formData.name) newErrors.name = "Nama wajib diisi";
    if (!formData.email) newErrors.email = "Email wajib diisi";
    if (isCreate && !formData.password) newErrors.password = "Kata sandi wajib diisi";
    else if (formData.password && formData.password.length < 6) newErrors.password = "Kata sandi minimal 6 karakter";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.warning("Mohon periksa kembali data yang ditandai merah");
      return;
    }
    setErrors({});

    try {
      setSubmitting(true);
      if (isCreate) {
        const res = await create(formData);
        const newUserId = res?.data?.id || res?.id;
        toast.success("Pengguna baru berhasil ditambahkan");
        onSuccess?.(newUserId);
      } else {
        // Password yang kosong tidak dikirim ke backend
        const payload = { name: formData.name, email: formData.email };
        if (formData.password.trim() !== "") payload.password = formData.password;
        await update(userId, payload);
        toast.success("Profil pengguna berhasil diperbarui");
        onRefresh?.();
      }
    } catch (err) {
      toast.error(`Gagal ${isCreate ? "menambahkan pengguna" : "memperbarui profil"}: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const fields = (
    <>
      <Field label={isCreate ? "Nama lengkap / instansi" : "Nama lengkap"} required error={errors.name} hint="Nama lengkap pemilik akun.">
        <Input name="name" value={formData.name} onChange={handleChange} disabled={submitting} error={!!errors.name} placeholder={isCreate ? "Contoh: Kabupaten Serang" : "Masukkan nama pengguna"} />
      </Field>
      <Field label="Alamat email" required error={errors.email} hint="Email untuk masuk ke sistem dan menerima pemberitahuan. Tidak boleh sama dengan akun lain.">
        <Input type="email" name="email" value={formData.email} onChange={handleChange} disabled={submitting} error={!!errors.email} placeholder="nama@contoh.com" />
      </Field>
      <Field label={isCreate ? "Password" : "Password baru"} required={isCreate} error={errors.password} hint="Minimal 6 karakter. Saat mengubah akun, kosongkan jika password tidak diganti.">
        <Input type="password" name="password" value={formData.password} onChange={handleChange} disabled={submitting} error={!!errors.password} placeholder={isCreate ? "Minimal 6 karakter" : "Biarkan kosong jika tidak diubah"} />
      </Field>
    </>
  );

  if (isCreate) {
    return (
      <FormShell onSubmit={handleSave} onCancel={onCancel} submitting={submitting} note="Akun baru. Role dan wilayah kerja diatur setelah akun dibuat.">
        {fields}
      </FormShell>
    );
  }

  return (
    <Card>
      <CardHeader icon={User} title="Profil dasar" />
      <CardBody>
        <form onSubmit={handleSave} className="space-y-4" noValidate>
          {fields}
          <div className="flex justify-end">
            <Button type="submit" variant="primary" icon={Save} loading={submitting}>
              {submitting ? "Menyimpan..." : "Simpan profil"}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
};

export default UserForm;
