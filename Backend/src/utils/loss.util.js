// Jenis kerugian disimpan di loss_material dan loss_physical, API tetap pakai teks gabungan ("Material", "Fisik", "Material dan Fisik")

// Ekspresi SELECT yang menggabungkan dua kolom menjadi teks `complaint_loss` (NULL bila belum dipilih).
export const LOSS_SELECT =
  "NULLIF(CONCAT_WS(' dan ', IF(cases.loss_material = 1, 'Material', NULL), IF(cases.loss_physical = 1, 'Fisik', NULL)), '') AS complaint_loss";

// Teks gabungan dari form menjadi dua penanda.
export const lossToFlags = (value) => {
  const text = String(value || "").toLowerCase();
  return { material: text.includes("material") ? 1 : 0, physical: text.includes("fisik") ? 1 : 0 };
};
