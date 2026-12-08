import React, { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, AlertTriangle, AlertCircle, Info } from "lucide-react";
import { cn } from "./cn";
import Button from "./Button";

const SIZES = { sm: "max-w-sm", md: "max-w-md", lg: "max-w-lg", xl: "max-w-2xl", "2xl": "max-w-4xl" };

// Popup tengah layar; tutup lewat Esc, klik latar, atau tombol silang. `footer` opsional, isi bisa bergulir
export const Modal = ({ title, description, icon: Icon, onClose, size = "md", footer, children, closeOnBackdrop = true }) => {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/50 backdrop-blur-[2px] animate-fade-in">
      <div
        className="flex min-h-full items-center justify-center p-4"
        onMouseDown={(e) => {
          if (closeOnBackdrop && e.target === e.currentTarget) onClose?.();
        }}
      >
        <div role="dialog" aria-modal="true" className={cn("w-full rounded-card border border-line bg-surface shadow-pop animate-pop-in", SIZES[size] || SIZES.md)}>
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              {Icon && (
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent-ink">
                  <Icon size={18} />
                </span>
              )}
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-ink">{title}</h2>
                {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
              </div>
            </div>
            <button type="button" onClick={onClose} aria-label="Tutup" className="-mr-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-control text-faint transition hover:bg-subtle hover:text-ink">
              <X size={18} />
            </button>
          </div>
          <div className="space-y-4 px-5 py-5">{children}</div>
          {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-subtle/50 px-5 py-3 rounded-b-card">{footer}</div>}
        </div>
      </div>
    </div>,
    document.body
  );
};

const CONFIRM_VARIANTS = {
  info: { icon: Info, chip: "bg-accent-soft text-accent-ink", button: "primary" },
  danger: { icon: AlertTriangle, chip: "bg-bad-soft text-bad-ink", button: "danger" },
  warning: { icon: AlertCircle, chip: "bg-warn-soft text-warn-ink", button: "primary" },
};

export const ConfirmDialog = ({
  isOpen,
  title = "Konfirmasi",
  message = "Apakah Anda yakin ingin melanjutkan?",
  confirmText = "Ya, Lanjutkan",
  cancelText = "Batal",
  variant = "info",
  isLoading = false,
  onConfirm,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape" && !isLoading) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;
  const v = CONFIRM_VARIANTS[variant] || CONFIRM_VARIANTS.info;
  const Icon = v.icon;
  // Label tombol panjang tidak muat sebaris di kotak sempit: tombol disusun menumpuk selebar kotak (aksi utama di atas).
  const stacked = String(cancelText).length + String(confirmText).length > 36;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-[2px] animate-fade-in">
      <div role="alertdialog" aria-modal="true" className="w-full max-w-sm rounded-card border border-line bg-surface p-5 shadow-pop animate-pop-in">
        <div className="flex gap-3.5">
          <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-full", v.chip)}>
            <Icon size={20} />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-ink">{title}</h3>
            <p className="mt-1 text-sm leading-relaxed text-muted">{message}</p>
          </div>
        </div>
        <div className={cn("mt-5 flex gap-2", stacked ? "flex-col-reverse" : "justify-end")}>
          <Button variant="secondary" block={stacked} onClick={onClose} disabled={isLoading}>
            {cancelText}
          </Button>
          <Button variant={v.button} block={stacked} onClick={onConfirm} loading={isLoading}>
            {isLoading ? "Memproses..." : confirmText}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
