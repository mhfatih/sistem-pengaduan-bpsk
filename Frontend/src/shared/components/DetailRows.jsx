import React from "react";
import { Info } from "lucide-react";
import { useModuleIcon } from "../hooks/useModuleIcon";
import { Button, Badge } from "../../ui";

export const Chip = ({ children, tone = "blue" }) => <Badge tone={tone === "emerald" ? "ok" : tone === "slate" ? "neutral" : "accent"}>{children}</Badge>;

// Isi popup rincian (hanya baca): hero di atas, note, lalu baris label dan nilai. rows: [[label, nilai], ...]
const DetailRows = ({ rows, onClose, hero, note, children }) => {
  const HeroIcon = useModuleIcon(hero?.moduleCode, hero?.icon);
  return (
    <>
      {hero && (
        <div className="flex items-center gap-3.5">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-base font-semibold text-accent-ink">
            {hero.initial ? hero.initial : HeroIcon ? <HeroIcon size={20} /> : null}
          </span>
          <div className="min-w-0">
            <p className="break-words text-base font-semibold text-ink">{hero.title || "-"}</p>
            {hero.subtitle && <p className="mt-0.5 break-words text-xs text-muted">{hero.subtitle}</p>}
            {hero.badges && <div className="mt-1.5 flex flex-wrap gap-1.5">{hero.badges}</div>}
          </div>
        </div>
      )}

      {note && (
        <div className="flex items-start gap-2.5 rounded-control bg-accent-soft p-3 text-xs leading-relaxed text-accent-ink">
          <Info size={15} className="mt-0.5 shrink-0" />
          <span>{note}</span>
        </div>
      )}

      <dl className="divide-y divide-line">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-start justify-between gap-6 py-2.5">
            <dt className="shrink-0 text-sm text-muted">{label}</dt>
            <dd className="min-w-0 break-words text-right text-sm font-medium text-ink">{value || "-"}</dd>
          </div>
        ))}
      </dl>

      {children}

      <div className="flex justify-end pt-1">
        <Button onClick={onClose}>Tutup</Button>
      </div>
    </>
  );
};

export default DetailRows;
