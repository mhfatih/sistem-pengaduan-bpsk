import { BrevoClient } from "@getbrevo/brevo";
import nodemailer from "nodemailer";
import fs from "fs";
import "dotenv/config";

// SMTP (Nodemailer) buat lokal, atau Brevo HTTP API kalau BREVO_API_KEY diisi (free tier hosting blokir port SMTP). Env di-trim biar whitespace tersembunyi nggak ikut
const brevoKey = (process.env.BREVO_API_KEY || "").trim();
const brevo = brevoKey ? new BrevoClient({ apiKey: brevoKey }) : null;

const smtp = brevo
  ? null
  : nodemailer.createTransport({
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT),
      secure: false,
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    });

// MAIL_FROM berformat "Nama <email>" -- Brevo butuh field name & email terpisah, jadi diparsing di sini.
const parseSender = (raw) => {
  const match = (raw || "").match(/^(.*)<(.+)>$/);
  if (match) return { name: match[1].trim().replace(/^"|"$/g, ""), email: match[2].trim() };
  return { email: raw };
};

// Brevo butuh attachment base64 dengan field `name`; Nodemailer terima Buffer atau path langsung
const toBrevoAttachment = async ({ filename, content, path }) => {
  const buffer = content ? (Buffer.isBuffer(content) ? content : Buffer.from(content)) : await fs.promises.readFile(path);
  return { name: filename, content: buffer.toString("base64") };
};

export const sendMail = async ({ to, subject, html, text, attachments = [] }) => {
  try {
    if (smtp) {
      await smtp.sendMail({ from: process.env.MAIL_FROM, to, subject, html, text, attachments });
      return true;
    }

    const brevoAttachments = await Promise.all(attachments.map(toBrevoAttachment));
    await brevo.transactionalEmails.sendTransacEmail({
      sender: parseSender(process.env.MAIL_FROM),
      to: [{ email: to }],
      subject,
      htmlContent: html,
      textContent: text,
      attachment: brevoAttachments.length ? brevoAttachments : undefined,
    });
    return true;
  } catch (err) {
    console.error("MAIL SEND ERROR:", err.message);
    throw new Error("Gagal mengirim email");
  }
};
