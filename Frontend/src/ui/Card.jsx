import React from "react";
import { cn } from "./cn";

export const Card = ({ className, children, ...rest }) => (
  <section className={cn("rounded-card border border-line bg-surface shadow-card", className)} {...rest}>
    {children}
  </section>
);

// Kepala kartu: ikon, judul, keterangan, aksi di kanan; di layar sempit aksi turun ke bawah judul
export const CardHeader = ({ icon: Icon, title, subtitle, actions, className }) => (
  <div className={cn("flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 border-b border-line px-5 py-3.5", className)}>
    <div className="flex min-w-0 basis-[13rem] flex-1 items-center gap-3">
      {Icon && (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-accent-soft text-accent-ink">
          <Icon size={16} />
        </span>
      )}
      <div className="min-w-0">
        <h3 className="text-sm font-semibold text-ink">{title}</h3>
        {subtitle && <p className="text-xs text-muted">{subtitle}</p>}
      </div>
    </div>
    {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </div>
);

export const CardBody = ({ className, children }) => <div className={cn("p-5", className)}>{children}</div>;

export default Card;
