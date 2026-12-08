import { db } from "../../../config/database.js";

// --- basis pengetahuan ---

export const getAllKnowledge = async () => {
  const [rows] = await db.query("SELECT * FROM chat_knowledge ORDER BY sort_order, code");
  return rows;
};

export const getActiveKnowledge = async () => {
  const [rows] = await db.query("SELECT code, title, content, keywords FROM chat_knowledge WHERE is_active = 1 ORDER BY sort_order, code");
  return rows;
};

export const getKnowledgeById = async (id) => {
  const [rows] = await db.query("SELECT * FROM chat_knowledge WHERE id = ?", [id]);
  return rows[0] || null;
};

export const nextKnowledgeNumber = async () => {
  const [[row]] = await db.query("SELECT COALESCE(MAX(sort_order), 0) + 1 AS next FROM chat_knowledge");
  return Number(row.next);
};

export const createKnowledge = async ({ id, code, title, content, keywords, is_active, sort_order, updated_by }) => {
  await db.query(
    "INSERT INTO chat_knowledge (id, code, title, content, keywords, is_active, sort_order, updated_by) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [id, code, title, content, keywords, is_active, sort_order, updated_by]
  );
};

export const updateKnowledge = async (id, { title, content, keywords, is_active, updated_by }) => {
  await db.query(
    "UPDATE chat_knowledge SET title = ?, content = ?, keywords = ?, is_active = ?, updated_by = ? WHERE id = ?",
    [title, content, keywords, is_active, updated_by, id]
  );
};

export const removeKnowledge = async (id) => {
  await db.query("DELETE FROM chat_knowledge WHERE id = ?", [id]);
};

// --- log pertanyaan ---

export const createLog = async ({ id, question, answer, sections, status, user_id }) => {
  await db.query(
    "INSERT INTO chat_logs (id, question, answer, sections, status, user_id) VALUES (?, ?, ?, ?, ?, ?)",
    [id, question, answer, sections, status, user_id]
  );
};

const logFilters = (search, status) => {
  const conditions = [];
  const params = [];
  if (search) {
    conditions.push("(question LIKE ? OR answer LIKE ?)");
    params.push(`%${search}%`, `%${search}%`);
  }
  if (status) {
    conditions.push("status = ?");
    params.push(status);
  }
  return { where: conditions.length ? ` WHERE ${conditions.join(" AND ")}` : "", params };
};

export const getLogs = async (limit, offset, search, status) => {
  const { where, params } = logFilters(search, status);
  const [rows] = await db.query(
    `SELECT id, question, answer, sections, status, created_at FROM chat_logs${where} ORDER BY created_at DESC, id LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  return rows;
};

export const countLogs = async (search, status) => {
  const { where, params } = logFilters(search, status);
  const [[row]] = await db.query(`SELECT COUNT(*) AS total FROM chat_logs${where}`, params);
  return row.total;
};

// Log berisi pertanyaan pengguna sehingga tidak disimpan selamanya.
export const removeOldLogs = async (days) => {
  const [result] = await db.query("DELETE FROM chat_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)", [days]);
  return result.affectedRows;
};

export const removeLog = async (id) => {
  const [result] = await db.query("DELETE FROM chat_logs WHERE id = ?", [id]);
  return result.affectedRows;
};
