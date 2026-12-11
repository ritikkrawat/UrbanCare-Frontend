import * as React from "react";
import { cva } from "class-variance-authority";
import { CircleAlert } from "lucide-react";
import { cn } from "../../lib/utils";
import { initials } from "../../lib/format";

// ── Badge ────────────────────────────────────────────────────────────────────
// A word on its wash, as the CRM's pills: 12px semibold, fully round.
const badgeVariants = cva(
  "inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 text-chip font-semibold [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground",
        secondary: "bg-pill-none text-pill-none-fg",
        destructive: "bg-pill-high text-pill-high-fg",
        success: "bg-pill-resolved text-pill-resolved-fg",
        warning: "bg-pill-medium text-pill-medium-fg",
        brand: "bg-brand-wash text-brand-strong",
        outline: "border border-border text-foreground",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

// ── Skeleton ─────────────────────────────────────────────────────────────────
export function Skeleton({ className, ...props }) {
  return <div className={cn("animate-pulse rounded-md bg-border-soft", className)} {...props} />;
}

// ── Separator ────────────────────────────────────────────────────────────────
export function Separator({ className, orientation = "horizontal", ...props }) {
  return (
    <div
      role="none"
      className={cn("shrink-0 bg-border", orientation === "horizontal" ? "h-px w-full" : "h-full w-px", className)}
      {...props}
    />
  );
}

// ── Avatar ───────────────────────────────────────────────────────────────────
// Initials on one of the CRM's six soft tints, picked from the name, so a person keeps their
// colour everywhere. Never red or yellow — those mean an alert.
const TINTS = 6;

const tintFor = (name = "") => {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (h % TINTS) + 1;
};

export function Avatar({ name, className, style }) {
  const t = tintFor(name);
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex size-8 shrink-0 select-none items-center justify-center rounded-full text-[11px] font-bold",
        className
      )}
      style={{ background: `var(--tint-${t}-bg)`, color: `var(--tint-${t}-fg)`, ...style }}
    >
      {initials(name)}
    </span>
  );
}

// ── Alert ────────────────────────────────────────────────────────────────────
export function Alert({ className, variant = "default", title, children, icon: Icon = CircleAlert }) {
  return (
    <div
      role="alert"
      className={cn(
        "flex gap-3 rounded-lg px-4 py-3 text-body",
        variant === "destructive" ? "bg-pill-high text-pill-high-fg" : "glass-field border",
        className
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <div className="grid gap-1">
        {title && <div className="font-semibold leading-none">{title}</div>}
        {children && <div className={cn(variant === "destructive" ? "opacity-90" : "text-muted-foreground")}>{children}</div>}
      </div>
    </div>
  );
}
