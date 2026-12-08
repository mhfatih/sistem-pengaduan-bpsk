// Proxy tipis ke workflow n8n; URL webhook di .env (N8N_CHAT_WEBHOOK_URL). Pemeriksaan pesan dan pemilihan konteks dilakukan di n8n
import { randomUUID } from "node:crypto";
import * as chatRepo from "../repository/repository.js";
import * as caseRepo from "../../case/repository/repository.js";
import * as workAreaRepo from "../../workArea/repository/repository.js";
import * as configRepo from "../../config/repository/repository.js";

const TIMEOUT_MS = 30000;
const MAX_ATTEMPTS = 2;
const RETRY_DELAY_MS = 1000;
const UNAVAILABLE_MESSAGE =
  "Chatbot sedang tidak dapat diakses. Silakan coba lagi beberapa saat lagi atau hubungi kantor BPSK secara langsung.";

// Bentuk response node "Respond to Webhook" bisa macem-macem; dicoba beberapa nama field yang umum dipakai.
const extractReply = (data) =>
  data?.reply ?? data?.output ?? data?.message ?? data?.text ?? (typeof data === "string" ? data : null);

// Status jawaban untuk log: "ditolak" (disaring workflow), "tidak" (chatbot menyatakan tidak punya informasinya),
// "gagal" (workflow tidak menjawab), selain itu "ya".
const UNANSWERED_PATTERN = /belum punya|tidak punya informasi|belum tersedia|hanya (bisa|dapat) membantu|tidak bisa/i;

// Log tidak boleh menggagalkan balasan ke pengguna, jadi galatnya hanya dicatat.
const saveLog = (question, answer, sections, status, user) =>
  chatRepo
    .createLog({ id: randomUUID(), question, answer, sections: sections.join(", ").slice(0, 100) || null, status, user_id: user?.id || null })
    .catch((err) => console.error("Gagal menyimpan log chatbot:", err.message));

export const send = async (message, sessionId, user) => {
  if (!message || typeof message !== "string" || !message.trim()) {
    throw new Error("Pesan tidak boleh kosong");
  }
  if (message.length > 2000) {
    throw new Error("Pesan terlalu panjang (maksimal 2000 karakter)");
  }

  const webhookUrl = process.env.N8N_CHAT_WEBHOOK_URL;
  if (!webhookUrl) {
    throw new Error("Chatbot belum dikonfigurasi. Hubungi administrator.");
  }

  const payload = JSON.stringify({
    message: message.trim(),
    sessionId: sessionId || null,
    // Cuma dikirim kalau user lagi login; dipakai n8n buat lookup "kasus saya"
    user: user ? { id: user.id, name: user.name } : null,
  });

  // n8n bisa lambat di percobaan pertama (cold start) atau modelnya gagal sesaat, jadi dicoba ulang sekali
  let data = null;
  let reply = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS && !reply; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const res = await fetch(webhookUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        signal: controller.signal,
      });
      if (res.ok) {
        data = await res.json().catch(() => null);
        reply = extractReply(data);
      }
    } catch {
    } finally {
      clearTimeout(timeout);
    }
    if (!reply && attempt < MAX_ATTEMPTS) await new Promise((r) => setTimeout(r, RETRY_DELAY_MS));
  }

  // Workflow n8n tidak dapat dihubungi atau tidak memberi jawaban setelah percobaan ulang.
  if (!reply) {
    saveLog(message.trim(), null, [], "gagal", user);
    throw new Error(UNAVAILABLE_MESSAGE);
  }

  const sources = Array.isArray(data?.contextIds) ? data.contextIds : [];
  const status = data?.blocked ? "ditolak" : UNANSWERED_PATTERN.test(String(reply)) ? "tidak" : "ya";
  saveLog(message.trim(), String(reply), sources, status, user);

  return { reply, sumber: sources, ...(data?.blocked ? { blocked: true } : {}) };
};

// Dipanggil balik oleh n8n (internalAuthMiddleware); cuma balikin status dan tanggal
export const caseStatus = async (caseNumber) => {
  const trimmed = (caseNumber || "").trim();
  if (!trimmed) throw new Error("Nomor register wajib diisi");

  const data = await caseRepo.getStatusByCaseNumber(trimmed);
  if (!data) throw new Error("Pengaduan dengan nomor register tersebut tidak ditemukan");

  return data;
};

export const myCases = async (userId) => {
  if (!userId) throw new Error("userId wajib diisi");
  return caseRepo.getSummaryByUserId(userId);
};

// Dipanggil balik oleh n8n (tool info_wilayah_kerja); hanya data publik kantor dan cakupan wilayah
export const workAreas = async () => {
  const [wilayah_kerja, cfg] = await Promise.all([workAreaRepo.getPublicWithCities(), configRepo.getPublic()]);
  return {
    kontak_bpsk_provinsi_banten: {
      telepon: cfg?.contact_phone || "",
      email: cfg?.contact_email || "",
      jam_operasional: cfg?.contact_hours || "",
    },
    kantor_wilayah_kerja: wilayah_kerja,
  };
};

// Dipanggil workflow n8n pada setiap pertanyaan, sehingga perubahan dari menu Chatbot langsung berlaku.
export const knowledge = async () => {
  const rows = await chatRepo.getActiveKnowledge();
  return rows.map((r) => ({ id: r.code, title: r.title, text: r.content, keywords: r.keywords || "" }));
};
