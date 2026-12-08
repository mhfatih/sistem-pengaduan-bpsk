import React from "react";
import { Clock } from "lucide-react";
import { cn } from "../../../ui";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const parseDate = (value) => {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
};

const countdown = (date) => {
  if (!date) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((date - today) / 86400000);
  if (days <= 0) return { text: "Hari ini", urgent: true };
  if (days === 1) return { text: "Besok", urgent: true };
  return { text: `${days} hari lagi`, urgent: false };
};

// Satu baris agenda sidang: blok tanggal di kiri, "Sidang ke-N" sebagai judul, dan hitung mundur di kanan.
const UpcomingCourtItem = ({ court, onClick, showReporter = true }) => {
  const date = parseDate(court.date);
  const remaining = countdown(date);
  const detail = [showReporter ? court.reporter_name : null, court.city_name, court.work_area_name].filter(Boolean).join(" · ");

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center gap-3 rounded-control border border-line p-2.5 text-left transition hover:border-line-strong hover:bg-subtle/60"
    >
      <div className="w-12 shrink-0 rounded-control bg-accent-soft py-1.5 text-center text-accent-ink">
        <p className="text-base font-semibold leading-none">{date ? String(date.getDate()).padStart(2, "0") : "-"}</p>
        <p className="mt-1 text-[10px] font-semibold uppercase tracking-wide opacity-80">{date ? MONTHS[date.getMonth()] : ""}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-ink">Sidang ke-{court.session_number || 1}</p>
        <p className="truncate text-xs text-muted">{court.case_number || "-"}</p>
        {detail && <p className="truncate text-xs text-faint">{detail}</p>}
      </div>
      <div className="shrink-0 text-right">
        {remaining && <p className={cn("text-xs font-semibold", remaining.urgent ? "text-bad" : "text-ink")}>{remaining.text}</p>}
        <p className="flex items-center justify-end gap-1 text-[11px] text-muted">
          <Clock size={10} /> {court.time ? String(court.time).slice(0, 5) : "-"}
        </p>
      </div>
    </button>
  );
};

export default UpcomingCourtItem;
