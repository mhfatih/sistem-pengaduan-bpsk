import { Scale } from "lucide-react";
import { cn } from "./cn";

// Pita gradasi dengan ikon samar dan titik-titik seperti hero landing page; `side` sisi hiasan, `dots` mematikan titik
export const HeroBand = ({ icon: Icon = Scale, side = "right", dots = true, compact = false, className, children }) => (
  <div
    className={cn(
      "relative overflow-hidden rounded-card border border-line bg-gradient-to-br from-blue-50 via-gray-100 to-blue-50 dark:from-slate-900/60 dark:via-slate-900/60 dark:to-slate-900/60",
      compact ? "p-4" : "p-5 sm:p-6",
      className
    )}
  >
    <Icon
      size={170}
      strokeWidth={1.5}
      className={cn(
        "pointer-events-none absolute hidden text-blue-900/[0.1] dark:text-blue-300/[0.12] md:block",
        side === "right" ? "-right-8 -top-10 rotate-12" : "-bottom-10 -left-8 -rotate-12"
      )}
    />
    {dots && (
      <div
        className={cn("pointer-events-none absolute top-4 hidden h-20 w-20 xl:block", side === "right" ? "right-44" : "left-44")}
        style={{ backgroundImage: "radial-gradient(rgba(96,165,250,0.9) 1.8px, transparent 1.8px)", backgroundSize: "14px 14px" }}
      />
    )}
    <div className="relative">{children}</div>
  </div>
);

export const GradientName = ({ children }) => (
  <span className="bg-gradient-to-r from-slate-700 to-blue-700 bg-clip-text text-transparent dark:from-slate-200 dark:to-blue-400">{children}</span>
);
