import React, { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword } from "../api";

import AuthLayout from "../components/AuthLayout";
import Header from "../components/Header";
import Form from "../components/Form";
import Input from "../components/Input";
import Button from "../components/Button";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await forgotPassword({ email });
      setSuccess("Link reset password sudah dikirim ke email kamu");
    } catch (err) {
      setError(err.message || "Gagal mengirim email");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <LoadingOverlay
        show={loading}
        title="Mengirim Email..."
        message="Mohon tunggu sebentar, link reset password sedang dikirim."
      />

      <Header
        title="Lupa Password"
        subtitle="Masukkan email Anda, kami kirimkan tautan untuk mengatur ulang password"
      />

      <Form onSubmit={handleSubmit} error={error}>
        {success && (
          <div className="bg-ok-soft text-ok-ink px-4 py-2 rounded-control text-sm">
            {success}
          </div>
        )}

        <Input
          type="email"
          placeholder="Email"
          hint="Masukkan email akun Anda. Link untuk mengatur ulang password akan dikirim ke email ini."
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <Button loading={loading} text="Kirim Link Reset" />
      </Form>

      <p className="text-center text-muted mt-6">
        Sudah ingat password?{" "}
        <Link to="/login" className="text-accent-ink font-medium hover:underline">
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
};

export default ForgotPassword;
