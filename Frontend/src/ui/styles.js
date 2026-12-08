import { cn } from "./cn";

// Kelas gaya bersama (bukan komponen) untuk tombol, kolom isian, dan nada status.

const BUTTON_VARIANTS = {
  primary: "bg-gradient-to-r from-slate-700 to-slate-900 text-white hover:from-slate-600 hover:to-slate-800 dark:bg-none dark:bg-accent dark:text-on-accent dark:hover:bg-accent-hover shadow-card border border-transparent",
  secondary: "bg-surface text-ink border border-line-strong hover:bg-subtle",
  soft: "bg-accent-soft text-accent-ink border border-transparent hover:brightness-95",
  ghost: "bg-transparent text-muted border border-transparent hover:bg-subtle hover:text-ink",
  danger: "bg-bad text-white border border-transparent hover:brightness-95 shadow-card",
  "danger-soft": "bg-bad-soft text-bad-ink border border-transparent hover:brightness-95",
};

const BUTTON_SIZES = {
  xs: "h-7 px-2.5 text-xs gap-1.5",
  sm: "h-8 px-3 text-[13px] gap-1.5",
  md: "h-9 px-4 text-sm gap-2",
  lg: "h-11 px-5 text-sm gap-2",
};

export const buttonClass = ({ variant = "secondary", size = "md", block = false, className } = {}) =>
  cn(
    "inline-flex items-center justify-center rounded-control font-medium whitespace-nowrap transition select-none",
    "disabled:opacity-50 disabled:pointer-events-none",
    BUTTON_VARIANTS[variant] || BUTTON_VARIANTS.secondary,
    BUTTON_SIZES[size] || BUTTON_SIZES.md,
    block && "w-full",
    className
  );

// Kelas dasar semua kolom isian (input, select, textarea).
export const controlClass = (hasError, extra) =>
  cn(
    "w-full rounded-control border bg-surface px-3 text-sm text-ink transition",
    "placeholder:text-faint focus:outline-none focus:ring-2",
    "disabled:cursor-not-allowed disabled:bg-subtle disabled:text-muted",
    hasError
      ? "border-bad focus:border-bad focus:ring-bad/25"
      : "border-line-strong hover:border-faint focus:border-accent focus:ring-accent/20",
    extra
  );

// Kotak centang dan radio memakai kontrol bawaan browser dengan warna aksen.
export const checkboxClass = "h-4 w-4 shrink-0 cursor-pointer rounded border-line-strong accent-[rgb(var(--accent))] disabled:cursor-not-allowed disabled:opacity-50";

// Nada lencana untuk status pengaduan (nilai bahasa Inggris dari database).
export const CASE_TONE = {
  Draft: "neutral",
  Submitted: "accent",
  Approved: "ok",
  "In Progress": "warn",
  Completed: "ok",
  Withdrawn: "bad",
  Rejected: "bad",
};

// Nada lencana untuk status persidangan.
export const COURT_TONE = {
  draft: "neutral",
  scheduled: "accent",
  rescheduled: "warn",
  absent: "warn",
  cancelled: "bad",
  completed: "ok",
};

export const rowNumber = (meta, index) => (meta ? (meta.current_page - 1) * meta.per_page + index + 1 : index + 1);
