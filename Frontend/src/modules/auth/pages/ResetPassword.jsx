import React, { useState } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import { resetPassword } from "../api";

import AuthLayout from "../components/AuthLayout";
import Header from "../components/Header";
import Form from "../components/Form";
import Input from "../components/Input";
import Button from "../components/Button";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!token) {
      return setError("Token tidak valid");
    }

    if (password !== confirmPassword) {
      return setError("Password tidak sama");
    }

    if (password.length < 6) {
      return setError("Password minimal 6 karakter");
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await resetPassword({
        token,
        new_password: password,
      });

      setSuccess("Password berhasil direset");

      // redirect ke login setelah 2 detik
      setTimeout(() => {
        navigate("/login");
      }, 2000);

    } catch (err) {
      setError(err.message || "Gagal reset password");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <LoadingOverlay
        show={loading}
        title="Menyimpan password..."
        message="Mohon tunggu sebentar, password Anda sedang diperbarui."
      />

      <Header
        title="Atur Ulang Password"
        subtitle="Masukkan password baru Anda"
      />

      <Form onSubmit={handleSubmit} error={error}>
        {success && (
          <div className="bg-ok-soft text-ok-ink px-4 py-2 rounded-control text-sm">
            {success}
          </div>
        )}

        <Input
          type="password"
          placeholder="Password baru"
          hint="Minimal 6 karakter. Klik ikon mata untuk melihat isinya."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Input
          type="password"
          placeholder="Ulangi password baru"
          hint="Ketik ulang password baru yang sama untuk memastikan tidak salah ketik."
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <Button loading={loading} text="Simpan Password Baru" />
      </Form>

      <p className="text-center text-muted mt-6">
        Kembali ke{" "}
        <Link to="/login" className="text-accent-ink font-medium hover:underline">
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
};

export default ResetPassword;
