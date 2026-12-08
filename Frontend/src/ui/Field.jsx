import React, { useState } from "react";
import { AlertCircle, Eye, EyeOff, ChevronDown, Search } from "lucide-react";
import { cn } from "./cn";
import { controlClass, checkboxClass } from "./styles";

export const FieldHint = ({ children }) => (children ? <p className="mt-1.5 text-xs leading-relaxed text-muted">{children}</p> : null);

export const FieldError = ({ children }) =>
  children ? (
    <p className="mt-1.5 flex items-start gap-1 text-xs font-medium text-bad animate-field-error-in">
      <AlertCircle size={13} className="mt-px shrink-0" />
      <span>{children}</span>
    </p>
  ) : null;

// Pembungkus kolom: label di atas, keterangan dan pesan galat di bawah.
export const Field = ({ label, hint, error, required, htmlFor, className, children }) => (
  <div className={className}>
    {label && (
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-medium text-ink">
        {label}
        {required && <span className="ml-0.5 text-bad">*</span>}
      </label>
    )}
    {children}
    <FieldHint>{hint}</FieldHint>
    <FieldError>{error}</FieldError>
  </div>
);

export const Input = React.forwardRef(({ error, className, type = "text", ...rest }, ref) => {
  const [show, setShow] = useState(false);
  if (type === "password") {
    return (
      <div className="relative">
        <input ref={ref} type={show ? "text" : "password"} className={controlClass(error, cn("h-10 pr-10 [&::-ms-reveal]:hidden", className))} {...rest} />
        <button
          type="button"
          tabIndex={-1}
          onClick={() => setShow((v) => !v)}
          aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
          className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-faint hover:text-ink"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    );
  }
  return <input ref={ref} type={type} className={controlClass(error, cn("h-10", className))} {...rest} />;
});
Input.displayName = "Input";

export const Textarea = React.forwardRef(({ error, className, rows = 4, ...rest }, ref) => (
  <textarea ref={ref} rows={rows} className={controlClass(error, cn("py-2.5 leading-relaxed", className))} {...rest} />
));
Textarea.displayName = "Textarea";

export const Select = React.forwardRef(({ error, className, children, ...rest }, ref) => (
  <div className="relative">
    <select ref={ref} className={controlClass(error, cn("h-10 cursor-pointer appearance-none pr-9", className))} {...rest}>
      {children}
    </select>
    <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-faint" />
  </div>
));
Select.displayName = "Select";

export const SearchInput = ({ className, ...rest }) => (
  <div className={cn("relative", className)}>
    <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
    <input type="text" className={controlClass(false, "h-9 pl-9")} {...rest} />
  </div>
);

export const Checkbox = ({ label, description, className, ...rest }) => (
  <label className={cn("flex cursor-pointer items-start gap-2.5", className)}>
    <input type="checkbox" className={cn(checkboxClass, "mt-0.5")} {...rest} />
    {(label || description) && (
      <span className="min-w-0">
        {label && <span className="block text-sm text-ink">{label}</span>}
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
    )}
  </label>
);

export const Radio = ({ label, description, className, ...rest }) => (
  <label className={cn("flex cursor-pointer items-start gap-2.5", className)}>
    <input type="radio" className={cn(checkboxClass, "mt-0.5 rounded-full")} {...rest} />
    {(label || description) && (
      <span className="min-w-0">
        {label && <span className="block text-sm text-ink">{label}</span>}
        {description && <span className="block text-xs text-muted">{description}</span>}
      </span>
    )}
  </label>
);

export const Switch = ({ checked, onChange, disabled, label, id }) => (
  <button
    id={id}
    type="button"
    role="switch"
    aria-checked={!!checked}
    aria-label={label}
    disabled={disabled}
    onClick={() => onChange && onChange(!checked)}
    className={cn(
      "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition disabled:opacity-50",
      checked ? "bg-accent" : "bg-line-strong"
    )}
  >
    <span className={cn("inline-block h-4 w-4 rounded-full bg-white shadow transition", checked ? "translate-x-[18px]" : "translate-x-0.5")} />
  </button>
);
