// Label status dalam Bahasa Indonesia; nilai di database tetap Inggris

const STATUS_LABELS = {
  draft: "Draf",
  submitted: "Diajukan",
  approved: "Disetujui",
  "in progress": "Diproses",
  completed: "Selesai",
  withdrawn: "Dicabut",
  cancelled: "Dibatalkan",
  rejected: "Ditolak",
  scheduled: "Terjadwal",
  rescheduled: "Dijadwalkan Ulang",
  absent: "Tidak Hadir",
};

export const statusLabel = (status) => {
  if (!status) return "-";
  return STATUS_LABELS[String(status).toLowerCase()] || status;
};
