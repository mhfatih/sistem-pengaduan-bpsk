import React, { useState, useEffect } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import { verifyOtp, resendOtp } from "../api";

import AuthLayout from "../components/AuthLayout";
import Header from "../components/Header";
import Form from "../components/Form";
import Input from "../components/Input";
import Button from "../components/Button";
import LoadingOverlay from "../../../shared/components/LoadingOverlay";
import { useAuth } from "../../../shared/hooks/useAuth";

const VerifyOtp = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { refetch } = useAuth();

  const email =
    location.state?.email || localStorage.getItem("verifyEmail");

  const getInitialTimer = () => {
    const saved = localStorage.getItem("resend_expired_at");
    if (!saved) return 0;

    const diff = Math.floor((new Date(saved) - new Date()) / 1000);
    return diff > 0 ? diff : 0;
  };

  const [otp, setOtp] = useState("");
  const [timer, setTimer] = useState(getInitialTimer);

  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (timer <= 0) return;

    const interval = setInterval(() => {
      setTimer((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  useEffect(() => {
    const saved = localStorage.getItem("resend_expired_at");

    if (saved) {
      const diff = Math.floor((new Date(saved) - new Date()) / 1000);
      if (diff > 0) setTimer(diff);
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!email) {
      return setError("Email tidak ditemukan, silakan register ulang");
    }

    setLoading(true);
    setError("");
    setSuccess("");

    try {
      await verifyOtp({ email, otp });

      setSuccess("Verifikasi berhasil");

      localStorage.removeItem("resend_expired_at");
      localStorage.removeItem("verifyEmail");

      // Refresh AuthContext dulu, sama seperti Login.jsx
      await refetch();

      setTimeout(() => {
        navigate("/dashboard");
      }, 1500);

    } catch (err) {
      setError(err.message || "OTP tidak valid");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) return setError("Email tidak ditemukan");

    setResendLoading(true);
    setError("");
    setSuccess("");

    try {
      await resendOtp({ email });

      setSuccess("OTP baru berhasil dikirim");

      const expiredAt = new Date(Date.now() + 60 * 1000);
      localStorage.setItem("resend_expired_at", expiredAt);

      setTimer(60);

    } catch (err) {
      const message = err.message || "Gagal kirim ulang OTP";
      setError(message);

      // Kalau gagal karena cooldown ("Tunggu N detik"), samain timer lokal ke angka dari backend
      const match = message.match(/(\d+)\s*detik/);
      if (match) {
        const seconds = parseInt(match[1], 10);
        const expiredAt = new Date(Date.now() + seconds * 1000);
        localStorage.setItem("resend_expired_at", expiredAt);
        setTimer(seconds);
      }
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <AuthLayout>
      <LoadingOverlay
        show={loading || resendLoading}
        title={resendLoading ? "Mengirim Kode OTP..." : "Memverifikasi OTP..."}
        message={
          resendLoading
            ? "Mohon tunggu sebentar, kode OTP baru sedang dikirim."
            : "Mohon tunggu sebentar, kode OTP sedang diperiksa."
        }
      />

      <Header
        title="Verifikasi OTP"
        subtitle={`Masukkan kode OTP yang dikirim ke ${email}`}
      />

      <Form onSubmit={handleSubmit} error={error}>
        {success && (
          <div className="bg-ok-soft text-ok-ink px-4 py-2 rounded-control text-sm">
            {success}
          </div>
        )}

        <Input
          type="text"
          placeholder="Masukkan kode OTP"
          hint="Kode 6 digit yang dikirim ke email Anda, berlaku 5 menit. Cek juga folder spam atau promosi."
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
        />

        <Button loading={loading} text="Verifikasi" />
      </Form>

      <div className="text-center mt-4">
        {timer > 0 ? (
          <p className="text-muted text-sm">
            Kirim ulang OTP dalam {timer}s
          </p>
        ) : (
          <button
            onClick={handleResend}
            disabled={resendLoading}
            className="text-accent-ink hover:underline text-sm"
          >
            {resendLoading ? "Mengirim..." : "Kirim ulang OTP"}
          </button>
        )}
      </div>

      <p className="text-center text-muted mt-6">
        Kembali ke{" "}
        <Link to="/login" className="text-accent-ink font-medium hover:underline">
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
};

export default VerifyOtp;
