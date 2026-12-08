// Label hasil putusan dalam Bahasa Indonesia; nilai di database tetap Inggris

export const DECISION_OPTIONS = [
  { value: "Settlement", label: "Perdamaian" },
  { value: "Granted", label: "Gugatan Dikabulkan" },
  { value: "Rejected", label: "Gugatan Ditolak" },
  { value: "Dismissed", label: "Gugur" },
];

// Hasil putusan yang memuat nilai kerugian konsumen (wajib diisi pada form penyelesaian).
export const DECISIONS_WITH_LOSS = ["Settlement", "Granted"];

export const decisionLabel = (decision) => {
  if (!decision) return "-";
  return DECISION_OPTIONS.find((o) => o.value === decision)?.label || decision;
};
