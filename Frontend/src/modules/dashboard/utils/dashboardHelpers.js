// Warna batang sebaran status (mengikuti token warna sistem desain).
export const STATUS_BAR = {
  Draft: "bg-faint",
  Submitted: "bg-blue-600 dark:bg-accent",
  Approved: "bg-ok",
  "In Progress": "bg-warn",
  Completed: "bg-ok",
  Withdrawn: "bg-bad",
  Rejected: "bg-bad",
};

export const formatDateTime = (dateStr) => {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export const greetingByHour = () => {
  const h = new Date().getHours();
  if (h < 11) return "Selamat pagi";
  if (h < 15) return "Selamat siang";
  if (h < 18) return "Selamat sore";
  return "Selamat malam";
};
