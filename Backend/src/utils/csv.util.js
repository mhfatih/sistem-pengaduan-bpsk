// CSV laporan: pemisah titik koma dan BOM UTF-8 biar langsung kebaca benar di Excel
const SEPARATOR = ";";

// Sel berawalan = + - @ diberi apostrof biar nggak dianggap rumus Excel (formula injection)
const neutralize = (text) => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text);

export const csvCell = (value) => {
  if (value === null || value === undefined) return "";
  const text = neutralize(String(value));
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const buildCsv = (header, rows) => {
  const lines = [header, ...rows].map((row) => row.map(csvCell).join(SEPARATOR));
  return "\uFEFF" + lines.join("\r\n") + "\r\n";
};
