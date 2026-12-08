import { sendMail } from "../../../utils/mailer.util.js";
import { BRAND_NAME, button, callout, esc, note, p, renderEmail, strong } from "../../../utils/emailTemplate.util.js";

export const resetPassword = async (email, resetLink) => {
  const htmlContent = renderEmail({
    title: "Reset Password",
    eyebrow: "Keamanan Akun",
    heading: "Permintaan Reset Password",
    bodyHtml: `
      ${p("Halo,")}
      ${p(`Kami menerima permintaan untuk mereset password akun Anda di aplikasi ${esc(BRAND_NAME)}. Klik tombol di bawah ini untuk membuat password baru.`)}
      ${button(resetLink, "Reset Password")}
      ${note(`Jika tombol tidak berfungsi, salin dan tempel tautan berikut ke browser Anda:<br><a href="${esc(resetLink)}" style="color:#1d4ed8;word-break:break-all;">${esc(resetLink)}</a>`)}
      ${note(`Tautan ini berlaku selama ${strong("15 menit")}. Jika Anda tidak meminta reset password, abaikan email ini &mdash; password Anda tidak akan berubah.`)}
    `,
  });

  const textContent = `
Reset Password ${BRAND_NAME}
Halo,
Kami menerima permintaan untuk mereset password akun Anda di Aplikasi ${BRAND_NAME}. Silakan klik link berikut untuk mereset password Anda:
Tautan: ${resetLink}
Tautan ini berlaku selama 15 menit. Jika Anda tidak meminta reset password, silakan abaikan email ini.
Email ini dikirim secara otomatis oleh sistem ${BRAND_NAME}.
  `.trim();

  return sendMail({
    to: email,
    subject: "Reset Password",
    html: htmlContent,
    text: textContent,
  });
};

export const sendOTP = async (email, otp) => {
  const htmlContent = renderEmail({
    title: "Verifikasi Email",
    eyebrow: "Verifikasi Akun",
    heading: "Verifikasi Akun Anda",
    bodyHtml: `
      ${p("Halo,")}
      ${p(`Terima kasih telah mendaftar di aplikasi ${esc(BRAND_NAME)}. Masukkan kode OTP di bawah ini untuk memverifikasi akun Anda.`)}
      ${callout({ tone: "info", label: "Kode OTP Anda", value: otp, mono: true, big: true })}
      ${note(`Kode ini hanya berlaku selama ${strong("5 menit")}. Jangan bagikan kode ini kepada siapa pun demi keamanan akun Anda. Jika Anda tidak merasa melakukan pendaftaran, abaikan email ini.`)}
    `,
  });

  const textContent = `
Verifikasi Email - ${BRAND_NAME}
Halo,
Terima kasih telah mendaftar di Aplikasi ${BRAND_NAME}. Gunakan kode OTP di bawah ini untuk memverifikasi akun Anda:
Kode OTP: ${otp}
Kode OTP ini hanya berlaku selama 5 menit. Jangan bagikan kode ini kepada siapapun demi keamanan akun Anda.
Email ini dikirim secara otomatis oleh sistem ${BRAND_NAME}. Jika Anda tidak merasa melakukan pendaftaran ini, harap abaikan email ini.
  `.trim();

  return sendMail({
    to: email,
    subject: "Kode OTP Verifikasi Akun",
    html: htmlContent,
    text: textContent,
  });
};

// OTP konfirmasi penggantian email: dikirim ke alamat BARU supaya terbukti pemilik alamat itu yang meminta.
export const sendEmailChangeOTP = async (email, otp) => {
  const htmlContent = renderEmail({
    title: "Konfirmasi Email Baru",
    eyebrow: "Keamanan Akun",
    heading: "Konfirmasi Penggantian Email",
    bodyHtml: `
      ${p("Halo,")}
      ${p(`Seseorang meminta agar alamat ini dijadikan email akun di aplikasi ${esc(BRAND_NAME)}. Masukkan kode OTP di bawah ini untuk mengonfirmasi.`)}
      ${callout({ tone: "info", label: "Kode OTP Anda", value: otp, mono: true, big: true })}
      ${note(`Kode ini hanya berlaku selama ${strong("5 menit")}. Jika Anda tidak merasa memintanya, abaikan email ini; email akun tidak akan berubah.`)}
    `,
  });

  const textContent = `
Konfirmasi Penggantian Email - ${BRAND_NAME}
Masukkan kode OTP berikut untuk mengonfirmasi email baru akun Anda:
Kode OTP: ${otp}
Kode OTP ini hanya berlaku selama 5 menit. Jika Anda tidak merasa memintanya, abaikan email ini.
  `.trim();

  return sendMail({ to: email, subject: `Konfirmasi Email Baru - ${BRAND_NAME}`, html: htmlContent, text: textContent });
};
