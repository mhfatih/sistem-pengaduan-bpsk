import React from "react";
import { ChevronLeft, ChevronRight, Inbox } from "lucide-react";
import { cn } from "./cn";

// Tabel data minimalis: pembungkus bergulir horizontal, kepala tipis, baris berpemisah garis halus.
export const TableWrap = ({ className, children }) => (
  <div className={cn("overflow-x-auto", className)}>
    <table className="w-full min-w-[640px] border-collapse text-left text-sm">{children}</table>
  </div>
);

export const Thead = ({ children }) => <thead className="border-b border-line bg-subtle/60">{children}</thead>;

export const Th = ({ className, align = "left", children, ...rest }) => (
  <th
    className={cn(
      "whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-muted",
      align === "right" && "text-right",
      align === "center" && "text-center",
      className
    )}
    {...rest}
  >
    {children}
  </th>
);

export const Tr = ({ className, onClick, children }) => (
  <tr onClick={onClick} className={cn("border-b border-line last:border-0 transition-colors hover:bg-subtle/50", onClick && "cursor-pointer", className)}>
    {children}
  </tr>
);

export const Td = ({ className, align = "left", children, ...rest }) => (
  <td className={cn("px-4 py-3 align-middle text-ink", align === "right" && "text-right", align === "center" && "text-center", className)} {...rest}>
    {children}
  </td>
);

// Keadaan kosong / memuat untuk tabel dan daftar.
export const EmptyState = ({ icon: Icon = Inbox, title = "Belum ada data", description, action, className }) => (
  <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
    <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-subtle text-faint">
      <Icon size={20} />
    </span>
    <p className="text-sm font-medium text-ink">{title}</p>
    {description && <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const LoadingRows = ({ rows = 5, cols = 5 }) => (
  <>
    {Array.from({ length: rows }).map((_, r) => (
      <tr key={r} className="border-b border-line last:border-0">
        {Array.from({ length: cols }).map((__, c) => (
          <td key={c} className="px-4 py-3.5">
            <div className="h-3.5 animate-pulse rounded bg-subtle" style={{ width: `${55 + ((r * 7 + c * 13) % 40)}%` }} />
          </td>
        ))}
      </tr>
    ))}
  </>
);

export const Pagination = ({ meta, page, perPage, onPageChange, onPerPageChange }) => {
  if (!meta) return null;
  const start = meta.total === 0 ? 0 : (meta.current_page - 1) * meta.per_page + 1;
  const end = Math.min(meta.current_page * meta.per_page, meta.total);
  const navBtn = "flex h-8 w-8 items-center justify-center rounded-control border border-line-strong bg-surface text-muted transition hover:bg-subtle hover:text-ink disabled:pointer-events-none disabled:opacity-40";

  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-muted sm:flex-row">
      <p>
        Menampilkan <span className="font-semibold text-ink">{start}</span>-<span className="font-semibold text-ink">{end}</span> dari{" "}
        <span className="font-semibold text-ink">{meta.total}</span> data
      </p>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2">
          Baris
          <select
            value={perPage}
            onChange={(e) => onPerPageChange(Number(e.target.value))}
            className="h-8 cursor-pointer rounded-control border border-line-strong bg-surface px-2 text-xs text-ink focus:outline-none focus:ring-2 focus:ring-accent/20"
          >
            {[10, 25, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-1.5">
          <button type="button" aria-label="Halaman sebelumnya" disabled={meta.current_page === 1} onClick={() => onPageChange(page - 1)} className={navBtn}>
            <ChevronLeft size={16} />
          </button>
          <span className="min-w-[4.5rem] text-center">
            <span className="font-semibold text-ink">{meta.current_page}</span> / {meta.last_page || 1}
          </span>
          <button type="button" aria-label="Halaman berikutnya" disabled={meta.current_page >= meta.last_page} onClick={() => onPageChange(page + 1)} className={navBtn}>
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};
