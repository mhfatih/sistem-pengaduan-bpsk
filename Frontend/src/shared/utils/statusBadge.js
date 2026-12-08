// Kelas lencana status pengaduan dan persidangan; dipakai bareng `border` di elemen lencana

const TONES = {
  neutral: "bg-subtle text-muted border-line",
  accent: "bg-accent-soft text-accent-ink border-accent/20",
  ok: "bg-ok-soft text-ok-ink border-ok/25",
  warn: "bg-warn-soft text-warn-ink border-warn/25",
  bad: "bg-bad-soft text-bad-ink border-bad/25",
};

const CASE_TONE = {
  Draft: "neutral",
  Submitted: "accent",
  Approved: "ok",
  "In Progress": "warn",
  Completed: "ok",
  Withdrawn: "bad",
  Rejected: "bad",
};

const COURT_TONE = {
  draft: "neutral",
  scheduled: "accent",
  rescheduled: "warn",
  absent: "warn",
  cancelled: "bad",
  completed: "ok",
};

export const getCaseStatusBadgeClass = (status) => TONES[CASE_TONE[status] || "neutral"];
export const getCourtStatusBadgeClass = (status) => TONES[COURT_TONE[String(status || "").toLowerCase()] || "neutral"];

// Nada ("neutral" | "accent" | "ok" | "warn" | "bad") untuk komponen Badge.
export const caseTone = (status) => CASE_TONE[status] || "neutral";
export const courtTone = (status) => COURT_TONE[String(status || "").toLowerCase()] || "neutral";
