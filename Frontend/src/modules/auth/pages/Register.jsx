import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { register } from "../api";

import AuthLayout from "../components/AuthLayout";
import GoogleButton from "../components/GoogleButton";
import Header from "../components/Header";
import Form from "../components/Form";
import Input from "../components/Input";
import Button from "../components/Button";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";

const Register = () => {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      return setError("Password tidak sama");
    }

    if (password.length < 6) {
      return setError("Password minimal 6 karakter");
    }

    setLoading(true);
    setError("");

    try {
      await register({ name, email, password });

      // Disimpan biar email nggak hilang kalau halaman verify-otp di-refresh
      localStorage.setItem("verifyEmail", email);

      // register() langsung kirim OTP pertama di backend (cooldown 60 detik mulai di sana), jadi halaman verify-otp perlu tau
      const expiredAt = new Date(Date.now() + 60 * 1000);
      localStorage.setItem("resend_expired_at", expiredAt);

      navigate("/verify-otp", {
        state: { email }
      });
    } catch (err) {
      setError(err.message || "Pendaftaran gagal. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <LoadingOverlay
        show={loading}
        title="Membuat Akun..."
        message="Mohon tunggu sebentar, data Anda sedang diproses."
      />

      <Header
        title="Buat Akun Baru"
        subtitle="Daftar untuk mengajukan dan memantau pengaduan Anda"
      />

      <GoogleButton label="Daftar dengan Google" onError={setError} onLoading={setLoading} />

      <Form onSubmit={handleSubmit} error={error}>
        <Input
          type="text"
          placeholder="Nama lengkap"
          hint="Tulis nama lengkap sesuai identitas (KTP)."
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <Input
          type="email"
          placeholder="Email"
          hint="Gunakan email aktif. Kode OTP verifikasi akan dikirim ke email ini."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <Input
          type="password"
          placeholder="Password"
          hint="Minimal 6 karakter. Klik ikon mata untuk melihat isinya."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Input
          type="password"
          placeholder="Ulangi password"
          hint="Ketik ulang password yang sama untuk memastikan tidak salah ketik."
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
        />

        <Button loading={loading} text="Daftar" />
      </Form>

      <p className="text-center text-muted mt-6">
        Sudah punya akun?{" "}
        <Link to="/login" className="text-accent-ink font-medium hover:underline">
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
