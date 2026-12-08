import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, AlertCircle, CheckCircle2, Info, AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "./cn";
import Button from "./Button";
import { HeroBand } from "./HeroBand";

// Kepala halaman: judul, keterangan, tombol kembali (opsional), dan aksi di kanan.
export const PageHeader = ({ title, description, back, actions, className, icon }) => {
  const navigate = useNavigate();
  return (
    <HeroBand icon={icon} className={className}>
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {back && (
          <button
            type="button"
            onClick={() => (typeof back === "string" ? navigate(back) : navigate(-1))}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-muted transition hover:text-ink"
          >
            <ArrowLeft size={14} /> Kembali
          </button>
        )}
        <h1 className="truncate text-xl font-semibold tracking-tight text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </div>
    </HeroBand>
  );
};

// Pembungkus isi halaman dengan lebar maksimal dan jarak seragam.
export const Page = ({ width = "6xl", className, children }) => {
  const widths = { "3xl": "max-w-3xl", "4xl": "max-w-4xl", "5xl": "max-w-5xl", "6xl": "max-w-6xl", "7xl": "max-w-7xl" };
  return <div className={cn("mx-auto w-full space-y-6", widths[width] || widths["6xl"], className)}>{children}</div>;
};

const ALERT_TONES = {
  info: { icon: Info, box: "bg-accent-soft text-accent-ink border-accent/20" },
  ok: { icon: CheckCircle2, box: "bg-ok-soft text-ok-ink border-ok/25" },
  warn: { icon: AlertTriangle, box: "bg-warn-soft text-warn-ink border-warn/25" },
  bad: { icon: AlertCircle, box: "bg-bad-soft text-bad-ink border-bad/25" },
};

export const Alert = ({ tone = "info", title, children, className, action }) => {
  const t = ALERT_TONES[tone] || ALERT_TONES.info;
  const Icon = t.icon;
  return (
    <div role="status" className={cn("flex items-start gap-3 rounded-card border px-4 py-3 text-sm", t.box, className)}>
      <Icon size={17} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={cn("leading-relaxed", title && "mt-0.5 opacity-90")}>{children}</div>}
      </div>
      {action}
    </div>
  );
};

export const Spinner = ({ size = 18, className }) => <Loader2 size={size} className={cn("animate-spin text-muted", className)} />;

export const PageLoading = ({ text = "Memuat data..." }) => (
  <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted">
    <Spinner /> {text}
  </div>
);

export const PageError = ({ message, onRetry }) => (
  <Alert tone="bad" title="Terjadi kesalahan" action={onRetry && <Button size="xs" variant="secondary" onClick={onRetry}>Coba lagi</Button>}>
    {message}
  </Alert>
);

// Kontrol segmen (pengganti tab/filter pilihan tunggal).
export const Segmented = ({ options, value, onChange, size = "md", className }) => (
  <div className={cn("inline-flex rounded-control border border-line bg-subtle p-0.5", className)}>
    {options.map((opt) => {
      const active = opt.value === value;
      return (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "rounded-[6px] font-medium transition",
            size === "sm" ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-[13px]",
            active
              ? "bg-gradient-to-r from-slate-700 to-slate-900 text-white shadow-card dark:bg-none dark:bg-accent dark:text-on-accent"
              : "text-muted hover:text-ink"
          )}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

// Daftar label : nilai bergaya garis tipis (untuk detail data).
export const DescriptionList = ({ items, columns = 1, className }) => (
  <dl className={cn("grid gap-x-8", columns === 2 ? "sm:grid-cols-2" : columns === 3 ? "sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1", className)}>
    {items
      .filter(Boolean)
      .map(([label, value, opts]) => (
        <div key={label} className={cn("border-b border-line py-3 last:border-0", opts?.span === 2 && "sm:col-span-2")}>
          <dt className="text-xs font-medium text-muted">{label}</dt>
          <dd className="mt-1 break-words text-sm font-medium text-ink">{value || value === 0 ? value : <span className="text-faint">-</span>}</dd>
        </div>
      ))}
  </dl>
);

export const Avatar = ({ name = "", src, size = 32, className }) => {
  const initials = String(name)
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return (
    <span
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
      className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent-soft font-semibold text-accent-ink", className)}
    >
      {src ? <img src={src} alt={name} className="h-full w-full object-cover" /> : initials || "?"}
    </span>
  );
};

export const Divider = ({ children, className }) =>
  children ? (
    <div className={cn("flex items-center gap-3 text-xs text-faint", className)}>
      <span className="h-px flex-1 bg-line" /> {children} <span className="h-px flex-1 bg-line" />
    </div>
  ) : (
    <hr className={cn("border-line", className)} />
  );
