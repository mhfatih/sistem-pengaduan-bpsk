import React from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";

const LoadingOverlay = ({
  show = false,
  title = "Menyimpan Perubahan...",
  message = "Mohon tunggu sebentar, data sedang diproses.",
}) => {
  if (!show) return null;

  // Di-portal ke body agar `fixed` tidak terjebak di dalam elemen induk yang memakai transform.
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] animate-fade-in">
      <div className="flex min-w-[260px] flex-col items-center gap-3 rounded-card border border-line bg-surface px-8 py-7 shadow-pop">
        <Loader2 size={30} className="animate-spin text-accent" />
        <div className="text-center">
          <p className="text-sm font-semibold text-ink">{title}</p>
          <p className="mt-1 text-xs text-muted">{message}</p>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default LoadingOverlay;
