import React from "react";
import { Link } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { cn } from "./cn";
import { buttonClass } from "./styles";

// Tombol standar. `to` -> tautan internal, `href` -> tautan luar, selain itu <button>.
const Button = React.forwardRef(
  ({ variant = "secondary", size = "md", block, loading, icon: Icon, iconRight: IconRight, to, href, className, children, disabled, type = "button", ...rest }, ref) => {
    const classes = buttonClass({ variant, size, block, className });
    const iconSize = size === "xs" ? 13 : size === "lg" ? 17 : 15;
    const content = (
      <>
        {loading ? <Loader2 size={iconSize} className="animate-spin" /> : Icon ? <Icon size={iconSize} /> : null}
        {children}
        {IconRight && !loading && <IconRight size={iconSize} />}
      </>
    );
    if (to) return <Link ref={ref} to={to} className={classes} {...rest}>{content}</Link>;
    if (href) return <a ref={ref} href={href} className={classes} target="_blank" rel="noopener noreferrer" {...rest}>{content}</a>;
    return (
      <button ref={ref} type={type} disabled={disabled || loading} className={classes} {...rest}>
        {content}
      </button>
    );
  }
);
Button.displayName = "Button";

export const IconButton = React.forwardRef(({ icon: Icon, label, tone = "default", size = 16, className, ...rest }, ref) => {
  const tones = {
    default: "text-muted hover:text-ink hover:bg-subtle",
    accent: "text-muted hover:text-accent-ink hover:bg-accent-soft",
    danger: "text-muted hover:text-bad hover:bg-bad-soft",
    warn: "text-muted hover:text-warn hover:bg-warn-soft",
  };
  return (
    <button
      ref={ref}
      type="button"
      title={label}
      aria-label={label}
      className={cn("inline-flex h-8 w-8 items-center justify-center rounded-control transition disabled:opacity-40 disabled:pointer-events-none", tones[tone] || tones.default, className)}
      {...rest}
    >
      <Icon size={size} />
    </button>
  );
});
IconButton.displayName = "IconButton";

export default Button;
