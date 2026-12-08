import React from "react";
import { cn } from "./cn";

const TONES = {
  neutral: "bg-subtle text-muted border-line",
  accent: "bg-accent-soft text-accent-ink border-accent/20",
  ok: "bg-ok-soft text-ok-ink border-ok/25",
  warn: "bg-warn-soft text-warn-ink border-warn/25",
  bad: "bg-bad-soft text-bad-ink border-bad/25",
};

const DOTS = { neutral: "bg-faint", accent: "bg-blue-600 dark:bg-accent", ok: "bg-ok", warn: "bg-warn", bad: "bg-bad" };

// Lencana kecil. `dot` menambahkan titik penanda di kiri.
export const Badge = ({ tone = "neutral", dot, className, children }) => (
  <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium", TONES[tone] || TONES.neutral, className)}>
    {dot && <span className={cn("h-1.5 w-1.5 rounded-full", DOTS[tone] || DOTS.neutral)} />}
    {children}
  </span>
);

export default Badge;
