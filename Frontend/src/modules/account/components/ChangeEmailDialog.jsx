import React, { useEffect, useState } from "react";
import { Mail, Save, RotateCw } from "lucide-react";
import { requestEmailChange, confirmEmailChange } from "../api";
import { Link } from "react-router-dom";
import { useAuth } from "../../../shared/hooks/useAuth";
import { useToast } from "../../../shared/hooks/useToast";
import { Alert, Button, Field, Input, Modal } from "../../../ui";

const RESEND_SECONDS = 60;

// Ganti email dua langkah: email baru + password (OTP dikirim ke email baru), lalu masukkan OTP
const ChangeEmailDialog = ({ currentEmail, onClose, onChanged }) => {
  const toast = useToast();
  const { user } = useAuth();
  const [step, setStep] = useState("form");
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendCode = async () => {
    setError("");
    if (!newEmail.trim()) return setError("Email baru wajib diisi");
    if (!password) return setError("Password wajib diisi untuk konfirmasi");
    try {
      setSubmitting(true);
      const res = await requestEmailChange({ new_email: newEmail.trim(), password });
      setSentTo(res?.email || newEmail.trim());
      setStep("otp");
      setOtp("");
      setCooldown(RESEND_SECONDS);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const confirm = async () => {
    setError("");
    if (!/^\d{6}$/.test(otp)) return setError("Masukkan 6 digit kode OTP");
    try {
      setSubmitting(true);
      const res = await confirmEmailChange({ otp });
      toast.success("Email berhasil diganti");
      onChanged(res?.user?.email || sentTo);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  const footer = (
    <>
      {step === "otp" && (
        <Button
          onClick={() => {
            setStep("form");
            setError("");
          }}
          disabled={submitting}
        >
          Ubah email
        </Button>
      )}
      <Button onClick={onClose} disabled={submitting}>
        Batal
      </Button>
      <Button variant="primary" icon={Save} loading={submitting} onClick={step === "form" ? sendCode : confirm}>
        {step === "form" ? "Kirim kode" : "Konfirmasi"}
      </Button>
    </>
  );

  // Ganti email dikonfirmasi dengan password, jadi akun tanpa password diarahkan membuatnya dulu.
  if (user?.has_password === false) {
    return (
      <Modal title="Ganti Email" icon={Mail} onClose={onClose} footer={<Button onClick={onClose}>Tutup</Button>}>
        <Alert tone="info">
          Akun Anda belum mempunyai password.{" "}
          <Link to="/change-password" className="font-semibold underline">
            Buat password
          </Link>{" "}
          terlebih dahulu sebelum mengganti email.
        </Alert>
      </Modal>
    );
  }

  return (
    <Modal title="Ganti Email" icon={Mail} onClose={onClose} footer={footer}>
      {error && <Alert tone="bad">{error}</Alert>}

      {step === "form" ? (
        <>
          <Field label="Email saat ini">
            <Input type="email" value={currentEmail} disabled readOnly />
          </Field>
          <Field label="Email baru" required hint="Kode OTP akan dikirim ke email baru ini untuk memastikan alamatnya milik Anda.">
            <Input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} disabled={submitting} placeholder="nama@example.com" />
          </Field>
          <Field label="Password" required hint="Dimasukkan untuk memastikan yang mengganti email adalah Anda.">
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={submitting} placeholder="Masukkan password akun Anda" />
          </Field>
        </>
      ) : (
        <>
          <Alert tone="info">
            Kode OTP 6 digit sudah dikirim ke <strong>{sentTo}</strong>. Kode berlaku 5 menit. Cek juga folder spam.
          </Alert>
          <Field label="Kode OTP" hint="Email akun baru berubah setelah kode ini dikonfirmasi.">
            <Input
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
              disabled={submitting}
              className="text-center text-lg font-semibold tracking-[0.5em]"
              placeholder="······"
              autoFocus
            />
          </Field>
          <Button variant="ghost" size="sm" icon={RotateCw} onClick={sendCode} disabled={submitting || cooldown > 0}>
            {cooldown > 0 ? `Kirim ulang kode (${cooldown} dtk)` : "Kirim ulang kode"}
          </Button>
        </>
      )}
    </Modal>
  );
};

export default ChangeEmailDialog;
