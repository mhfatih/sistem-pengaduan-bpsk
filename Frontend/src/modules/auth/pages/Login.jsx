import React, { useState, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { login } from "../api";
import Captcha from "../components/Captcha";
import GoogleButton from "../components/GoogleButton";

import AuthLayout from "../components/AuthLayout";
import Header from "../components/Header";
import Form from "../components/Form";
import Input from "../components/Input";
import Button from "../components/Button";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { useAuth } from "../../../shared/hooks/useAuth";

const Login = () => {
  const navigate = useNavigate();
  const { refetch } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [captchaId, setCaptchaId] = useState("");
  const [captchaAnswer, setCaptchaAnswer] = useState("");
  const captchaRef = useRef(null);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");

    try {
      await login({ email, password, captcha_id: captchaId, captcha_answer: captchaAnswer });
      // AuthContext cuma di-fetch sekali di awal, jadi di-refresh manual di sini, kalau nggak ProtectedRoute masih baca isAuth lama
      await refetch();
      navigate("/dashboard");
    } catch (err) {
      setError(err.message || "Gagal masuk. Silakan coba lagi.");
      // Setiap kode captcha hanya berlaku sekali, jadi ambil yang baru setelah percobaan gagal.
      setCaptchaAnswer("");
      captchaRef.current?.reload();
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <LoadingOverlay
        show={loading}
        title="Memproses..."
        message="Mohon tunggu sebentar, sedang mengautentikasi akun Anda."
      />

      <Header
        title="Masuk"
        subtitle="Masuk ke akun Anda untuk melanjutkan"
      />

      <GoogleButton label="Masuk dengan Google" onError={setError} onLoading={setLoading} />

      <Form onSubmit={handleSubmit} error={error}>
        <Input
          type="email"
          placeholder="Email"
          hint="Email yang Anda gunakan saat mendaftar."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <Input
          type="password"
          placeholder="Password"
          hint="Daftar lewat Google dan belum membuat password? Gunakan tombol Google."
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />

        <Captcha ref={captchaRef} value={captchaAnswer} onChange={(e) => setCaptchaAnswer(e.target.value)} onIdChange={setCaptchaId} />

        <div className="text-right">
          <Link to="/forgot-password" className="text-sm text-accent-ink hover:underline">
            Lupa password?
          </Link>
        </div>

        <Button loading={loading} text="Masuk" />
      </Form>

      <p className="text-center text-muted mt-6">
        Belum punya akun?{" "}
        <Link to="/register" className="text-accent-ink font-medium hover:underline">
          Daftar
        </Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
