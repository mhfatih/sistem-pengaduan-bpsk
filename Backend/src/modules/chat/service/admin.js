// Pengelolaan chatbot oleh admin: basis pengetahuan (dibaca workflow n8n setiap ada pertanyaan) dan log pertanyaan.
import { randomUUID } from "node:crypto";
import * as repo from "../repository/repository.js";

const MAX_TITLE = 150;
const MAX_CONTENT = 5000;
const MAX_KEYWORDS = 500;

const clean = ({ title, content, keywords, is_active } = {}) => {
  const t = String(title || "").trim();
  const c = String(content || "").trim();
  const k = String(keywords || "")
    .split(",")
    .map((w) => w.trim().toLowerCase())
    .filter(Boolean)
    .join(", ");
  if (!t) throw new Error("Judul wajib diisi");
  if (t.length > MAX_TITLE) throw new Error(`Judul maksimal ${MAX_TITLE} karakter`);
  if (!c) throw new Error("Isi informasi wajib diisi");
  if (c.length > MAX_CONTENT) throw new Error(`Isi informasi maksimal ${MAX_CONTENT} karakter`);
  if (k.length > MAX_KEYWORDS) throw new Error(`Kata kunci maksimal ${MAX_KEYWORDS} karakter`);
  const active = is_active === undefined ? 1 : Number(Boolean(Number(is_active)));
  return { title: t, content: c, keywords: k || null, is_active: active };
};

const mustExist = async (id) => {
  if (!(await repo.getKnowledgeById(id))) throw new Error("Data tidak ditemukan");
};

export const listKnowledge = () => repo.getAllKnowledge();

export const createKnowledge = async (body, userId) => {
  const data = clean(body);
  const number = await repo.nextKnowledgeNumber();
  const row = { ...data, id: randomUUID(), code: `K${String(number).padStart(2, "0")}`, sort_order: number, updated_by: userId };
  await repo.createKnowledge(row);
  return repo.getKnowledgeById(row.id);
};

export const updateKnowledge = async (id, body, userId) => {
  await mustExist(id);
  await repo.updateKnowledge(id, { ...clean(body), updated_by: userId });
  return repo.getKnowledgeById(id);
};

export const removeKnowledge = async (id) => {
  await mustExist(id);
  await repo.removeKnowledge(id);
};

export const listLogs = async (page, perPage, search, status) => {
  const limit = Math.min(Math.max(perPage, 1), 100);
  const current = Math.max(page, 1);
  const data = await repo.getLogs(limit, (current - 1) * limit, search, status);
  const total = await repo.countLogs(search, status);
  return { data, meta: { total, per_page: limit, current_page: current, first_page: 1, last_page: Math.ceil(total / limit) } };
};

export const removeLog = async (id) => {
  if (!(await repo.removeLog(id))) throw new Error("Data tidak ditemukan");
};
