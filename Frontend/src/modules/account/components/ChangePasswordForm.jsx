import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { KeyRound, Save } from "lucide-react";
import { changePassword } from "../api";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useToast } from "../../../shared/hooks/useToast";
import { Alert, Button, Card, CardHeader, CardBody, Field, Input } from "../../../ui";

const ChangePasswordForm = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { user, refetch } = useAuth();
  // Akun yang dibuat lewat Google belum mempunyai password: formnya membuat password baru tanpa password lama.
  const isNew = user?.has_password === false;
  const [formData, setFormData] = useState({ old_password: "", new_password: "", confirmPassword: "" });
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if ((!isNew && !formData.old_password) || !formData.new_password || !formData.confirmPassword) {
      setErrorMessage("Semua kolom password wajib diisi!");
      return;
    }
    if (formData.new_password !== formData.confirmPassword) {
      setErrorMessage("Konfirmasi password baru tidak cocok!");
      return;
    }
    if (formData.new_password.length < 6) {
      setErrorMessage("Kata sandi baru minimal 6 karakter!");
      return;
    }

    try {
      setSubmitting(true);
      await changePassword({ old_password: formData.old_password, new_password: formData.new_password });
      if (isNew) {
        toast.success("Password berhasil dibuat. Sekarang Anda juga bisa masuk dengan email dan password.");
        await refetch();
        navigate("/profile");
        return;
      }
      // Cookie/sesi dibersihkan oleh backend, jadi kembali ke halaman login
      navigate("/login");
    } catch (err) {
      setErrorMessage(`Gagal menyimpan password: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <LoadingOverlay show={submitting} title="Menyimpan password..." message="Mohon tunggu sebentar, password Anda sedang disimpan." />

      <Card>
        <CardHeader
          icon={KeyRound}
          title="Informasi password"
          subtitle={isNew ? "Akun Anda belum mempunyai password" : "Anda akan diminta masuk kembali setelah password diganti"}
        />
        <CardBody>
          <form onSubmit={handleSave} className="mx-auto max-w-md space-y-4" noValidate>
            {errorMessage && <Alert tone="bad">{errorMessage}</Alert>}

            {!isNew && (
              <Field label="Password lama" required hint="Password yang Anda pakai sekarang, untuk memastikan ini memang Anda.">
                <Input type="password" name="old_password" value={formData.old_password} onChange={handleChange} disabled={submitting} placeholder="Masukkan password lama" />
              </Field>
            )}
            <Field label="Password baru" required hint="Minimal 6 karakter. Gunakan kombinasi huruf dan angka agar lebih aman.">
              <Input type="password" name="new_password" value={formData.new_password} onChange={handleChange} disabled={submitting} placeholder="Masukkan password baru" />
            </Field>
            <Field label="Konfirmasi password baru" required hint="Ketik ulang password baru yang sama.">
              <Input type="password" name="confirmPassword" value={formData.confirmPassword} onChange={handleChange} disabled={submitting} placeholder="Ulangi password baru" />
            </Field>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button onClick={() => navigate(-1)} disabled={submitting}>
                Batal
              </Button>
              <Button type="submit" variant="primary" icon={Save} loading={submitting}>
                {submitting ? "Menyimpan..." : "Simpan"}
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </>
  );
};

export default ChangePasswordForm;
