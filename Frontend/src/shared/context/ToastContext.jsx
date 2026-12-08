import React, { useCallback, useRef, useState } from "react";
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "lucide-react";
import { ToastContext } from "./toastContextInstance";

const DURATION_MS = 4500;

const VARIANTS = {
  success: { icon: CheckCircle2, iconClass: "text-ok", barClass: "bg-ok" },
  error: { icon: XCircle, iconClass: "text-bad", barClass: "bg-bad" },
  warning: { icon: AlertTriangle, iconClass: "text-warn", barClass: "bg-warn" },
  info: { icon: Info, iconClass: "text-blue-600 dark:text-accent", barClass: "bg-blue-600 dark:bg-accent" },
};

let idCounter = 0;

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timers = useRef({});

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (timers.current[id]) {
      clearTimeout(timers.current[id]);
      delete timers.current[id];
    }
  }, []);

  const addToast = useCallback(
    (variant, message) => {
      const id = ++idCounter;
      setToasts((prev) => [...prev, { id, variant, message }]);
      timers.current[id] = setTimeout(() => removeToast(id), DURATION_MS);
      return id;
    },
    [removeToast]
  );

  const toast = useRef({
    success: (message) => addToast("success", message),
    error: (message) => addToast("error", message),
    warning: (message) => addToast("warning", message),
    info: (message) => addToast("info", message),
  }).current;

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Notifikasi muncul di kanan atas, di bawah bilah atas, agar tidak menabrak tombol chat di kanan bawah. */}
      <div className="pointer-events-none fixed right-4 top-16 z-[10000] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5">
        {toasts.map((t) => {
          const cfg = VARIANTS[t.variant] || VARIANTS.info;
          const Icon = cfg.icon;
          return (
            <div
              key={t.id}
              role="alert"
              className="pointer-events-auto relative flex animate-toast-in items-start gap-3 overflow-hidden rounded-card border border-line bg-surface p-3.5 pr-9 shadow-pop"
            >
              <Icon size={18} className={`mt-0.5 shrink-0 ${cfg.iconClass}`} />
              <p className="break-words text-sm leading-relaxed text-ink">{t.message}</p>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                aria-label="Tutup notifikasi"
                className="absolute right-2 top-2 rounded p-1 text-faint transition hover:text-ink"
              >
                <X size={14} />
              </button>
              <div key={`${t.id}-bar`} className={`absolute bottom-0 left-0 h-0.5 ${cfg.barClass} animate-toast-shrink`} />
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
