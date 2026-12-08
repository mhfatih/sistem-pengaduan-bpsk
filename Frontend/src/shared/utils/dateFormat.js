const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

// "2026-10-08" -> "08 Okt 2026"
export const formatShortDate = (value) => {
  const m = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  return m ? `${m[3]} ${MONTHS[Number(m[2]) - 1]} ${m[1]}` : "-";
};

// "10:00:00" -> "10:00 WIB"
export const formatTimeWib = (value) => (value ? `${String(value).slice(0, 5)} WIB` : "-");
