import { useEffect, useRef, useState } from "react";
import {
  ArrowDown, ArrowRight, ArrowUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Droplets, HeartPulse, Lightbulb,
  LoaderCircle, PawPrint, Recycle, Search, Shapes, Siren, TrafficCone, Trees, Volume2, X,
} from "lucide-react";
import { cn } from "../lib/utils";
import { formatNumber, plural } from "../lib/format";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Combobox } from "./ui/combobox";
import { Input, Label } from "./ui/form-controls";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "./ui/dialog";

// ── Category / department icon ───────────────────────────────────────────────
// Complaint categories and officer departments are the same list (DEPARTMENTS in lib/format).
const CATEGORY_ICONS = {
  "Sanitation & Garbage": Recycle,
  "Street Light & Electricity": Lightbulb,
  "Traffic & Roads": TrafficCone,
  "Parks & Public Spaces": Trees,
  "Animal Issues": PawPrint,
  "Water Supply & Drainage": Droplets,
  "Noise & Pollution": Volume2,
  "Safety & Emergency": Siren,
  "Public Health & Hygiene": HeartPulse,
};

/** Small tinted icon chip for a category (its name is the tooltip). */
export function CategoryIcon({ category, className }) {
  const Icon = CATEGORY_ICONS[category] || Shapes;
  return (
    <span
      role="img"
      aria-label={category || "Category"}
      title={category}
      className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary", className)}
    >
      <Icon className="size-3" />
    </span>
  );
}

// ── Filter bar (top of a table card) ─────────────────────────────────────────
/**
 * One row of labelled filters. When they don't fit, the row scrolls sideways (it never wraps)
 * and fades at the edge with more behind it. While `activeCount` > 0, a line underneath says how
 * many `noun`s match (`matchCount`) and offers "× Clear filters (n)"; with no filter on it's hidden.
 */
export function FilterBar({ children, onReset, activeCount = 0, matchCount, noun, className }) {
  const [scrollRef, edges] = useScrollEdges();
  const fade = 28;
  // Fade the edge that has more filters hidden behind it.
  const mask =
    edges.left || edges.right
      ? `linear-gradient(to right, ${edges.left ? `transparent, #000 ${fade}px` : "#000"}, ${
          edges.right ? `#000 calc(100% - ${fade}px), transparent` : "#000"
        })`
      : undefined;
  return (
    <div className={cn("border-b", className)}>
      <div
        ref={scrollRef}
        className="flex items-end gap-3 overflow-x-auto px-4 pb-3 pt-4 [scrollbar-width:thin]"
        style={mask ? { maskImage: mask, WebkitMaskImage: mask } : undefined}
      >
        {children}
      </div>
      {/* Only while a filter is on: how many match + clear. */}
      {activeCount > 0 && (
        <div className="-mt-0.5 flex flex-wrap items-center justify-end gap-x-5 gap-y-1 px-4 pb-3 text-[13px]">
          {matchCount !== undefined && (
            <span className="font-semibold">
              {plural(matchCount, noun)} {matchCount === 1 ? "matches" : "match"} these filters
            </span>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 rounded-md text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-[14px]" />
              Clear filters <span className="tabular-nums">({activeCount})</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Ref for a sideways-scrolling box + whether there is more to see on the left / right. */
function useScrollEdges() {
  const ref = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => {
      const left = el.scrollLeft > 1;
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);
  return [ref, edges];
}

/**
 * Small uppercase label above a filter control. Fields share the row equally (never narrower
 * than 10.5rem); pass `className="flex-none"` for one that keeps its own width (date ranges, tabs).
 */
export function FilterField({ label, htmlFor, className, children }) {
  const labelClass = "text-[11px] font-semibold uppercase leading-none tracking-[0.06em] text-muted-foreground";
  return (
    <div className={cn("grid min-w-[10.5rem] flex-1 basis-0 content-start gap-2", className)}>
      {htmlFor ? <Label htmlFor={htmlFor} className={labelClass}>{label}</Label> : <span className={labelClass}>{label}</span>}
      {children}
    </div>
  );
}

/** Filter controls: 32px high, 13px text, flat, a shade lighter than the bar. */
const FILTER_CONTROL = "h-[32px] rounded-lg border-input bg-card px-2.5 text-[13px] shadow-none";

/** Labelled searchable dropdown for a filter bar. Takes Combobox props (value, onChange, options, icon…). */
export function FilterSelect({ id, label, className, ...comboboxProps }) {
  return (
    <FilterField label={label} htmlFor={id} className={className}>
      <Combobox
        id={id}
        className={cn(
          FILTER_CONTROL,
          "gap-2 hover:border-foreground/25 hover:bg-card hover:text-foreground active:scale-100 [&_svg]:size-[14px]"
        )}
        {...comboboxProps}
      />
    </FilterField>
  );
}

/** Labelled "from – to" pair of date inputs. */
export function FilterDateRange({ id, label, from, to, onFromChange, onToChange }) {
  const input = cn(FILTER_CONTROL, "w-[8.5rem] px-2");
  return (
    <FilterField label={label} htmlFor={`${id}-from`} className="min-w-0 flex-none">
      <div className="flex items-center gap-1.5">
        <Input id={`${id}-from`} type="date" value={from} max={to || undefined} onChange={(e) => onFromChange(e.target.value)} className={input} />
        <span className="text-muted-foreground">–</span>
        <Input type="date" aria-label={`${label}, until`} value={to} min={from || undefined} onChange={(e) => onToChange(e.target.value)} className={input} />
      </div>
    </FilterField>
  );
}

/** Labelled search box for a filter bar. */
export function FilterSearch({ id, label = "Search", value, onChange, placeholder, className }) {
  return (
    <FilterField label={label} htmlFor={id} className={cn("min-w-[16rem]", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-[14px] -translate-y-1/2 text-muted-foreground" />
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={cn(FILTER_CONTROL, "pl-8")} />
      </div>
    </FilterField>
  );
}

/** Segmented tabs sized for a filter bar (label + count per tab). */
export const filterTabsListClass = "h-[32px] rounded-lg p-[3px]";
export const filterTabsTriggerClass = "h-[26px] rounded-md px-2.5 text-[13px]";

// ── Status & priority ────────────────────────────────────────────────────────
const STATUS_DOT = {
  Pending: "bg-status-pending",
  "In Progress": "bg-status-progress",
  Resolved: "bg-status-resolved",
  Closed: "bg-status-closed",
};

export function StatusDot({ status, className }) {
  return <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[status] || "bg-muted-foreground", className)} />;
}

const STATUS_PILL = {
  Pending: "bg-amber-100 text-amber-800 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/20",
  "In Progress": "bg-blue-100 text-blue-800 ring-blue-600/20 dark:bg-blue-400/10 dark:text-blue-300 dark:ring-blue-400/20",
  Resolved: "bg-emerald-100 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/20",
  Closed: "bg-violet-100 text-violet-800 ring-violet-600/20 dark:bg-violet-400/10 dark:text-violet-300 dark:ring-violet-400/20",
};

export function StatusBadge({ status }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        STATUS_PILL[status] || "bg-muted text-muted-foreground ring-border"
      )}
    >
      <StatusDot status={status} className="size-1.5" />
      {status || "—"}
    </span>
  );
}

const PRIORITY = {
  High: { icon: ArrowUp, className: "bg-red-50 text-red-700 ring-red-600/20 dark:bg-red-400/10 dark:text-red-300 dark:ring-red-400/20" },
  Medium: { icon: ArrowRight, className: "bg-orange-50 text-orange-700 ring-orange-600/20 dark:bg-orange-400/10 dark:text-orange-300 dark:ring-orange-400/20" },
  Low: { icon: ArrowDown, className: "bg-slate-100 text-slate-600 ring-slate-500/20 dark:bg-slate-400/10 dark:text-slate-300 dark:ring-slate-400/20" },
};

export function PriorityLabel({ priority }) {
  const p = PRIORITY[priority] || PRIORITY.Medium;
  const Icon = p.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset", p.className)}>
      <Icon className="size-3" />
      {priority || "—"}
    </span>
  );
}

// ── Page header ──────────────────────────────────────────────────────────────
export function PageHeader({ icon: Icon, title, description, children }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex items-start gap-3">
        {Icon && <Icon aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />}
        <div className="grid gap-1">
          <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
          {description && <p className="text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

// ── Stat tile ────────────────────────────────────────────────────────────────
const TONES = {
  blue: { chip: "bg-blue-500/10 text-blue-600 dark:text-blue-400", bar: "bg-blue-500" },
  amber: { chip: "bg-amber-500/10 text-amber-600 dark:text-amber-400", bar: "bg-amber-500" },
  sky: { chip: "bg-sky-500/10 text-sky-600 dark:text-sky-400", bar: "bg-sky-500" },
  emerald: { chip: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400", bar: "bg-emerald-500" },
  violet: { chip: "bg-violet-500/10 text-violet-600 dark:text-violet-400", bar: "bg-violet-500" },
  red: { chip: "bg-red-500/10 text-red-600 dark:text-red-400", bar: "bg-red-500" },
};

/** label · value · optional note. `delta` = { text, good } colours the note by whether the change is good. */
export function StatCard({ label, value, note, delta, icon: Icon, loading, tone = "blue", onClick }) {
  const t = TONES[tone] || TONES.blue;
  return (
    <Card
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onClick()) : undefined}
      className={cn(
        "relative overflow-hidden p-5 transition-all duration-200",
        onClick && "cursor-pointer hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      )}
    >
      <span aria-hidden="true" className={cn("absolute inset-x-0 top-0 h-1", t.bar)} />
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        {Icon && (
          <span className={cn("flex size-9 items-center justify-center rounded-lg", t.chip)}>
            <Icon className="size-[18px]" />
          </span>
        )}
      </div>
      <div className="mt-1 text-3xl font-semibold tracking-tight">
        {loading ? <span className="inline-block h-9 w-16 animate-pulse rounded-md bg-muted align-middle" /> : value}
      </div>
      {(note || delta) && (
        <p className="mt-1 text-xs text-muted-foreground">
          {delta && !loading && (
            <span className={cn("font-medium", delta.good === null ? "text-foreground" : delta.good ? "text-emerald-700 dark:text-emerald-400" : "text-destructive")}>
              {delta.text}{" "}
            </span>
          )}
          {note}
        </p>
      )}
    </Card>
  );
}

// ── Empty state ──────────────────────────────────────────────────────────────
export function EmptyState({ icon: Icon, title, description, children, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 px-6 py-14 text-center", className)}>
      {Icon && (
        <div className="mb-1 flex size-12 items-center justify-center rounded-full bg-primary/10">
          <Icon className="size-6 text-primary" />
        </div>
      )}
      <p className="font-medium">{title}</p>
      {description && <p className="max-w-sm text-sm text-muted-foreground">{description}</p>}
      {children}
    </div>
  );
}

// ── Pagination ───────────────────────────────────────────────────────────────
const PAGE_SIZES = ["10", "15", "25", "50", "100"].map((n) => ({ value: n, label: n }));

export function TablePagination({ page, pageCount, onPageChange, pageSize, onPageSizeChange, total, selectedCount = 0 }) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-col gap-3 px-1 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted-foreground">
        {selectedCount > 0
          ? `${formatNumber(selectedCount)} of ${formatNumber(total)} selected`
          : total === 0
          ? "No results"
          : `Showing ${formatNumber(from)}–${formatNumber(to)} of ${formatNumber(total)}`}
      </p>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <div className="flex items-center gap-2">
          <span className="whitespace-nowrap font-medium">Rows per page</span>
          <Combobox
            aria-label="Rows per page"
            value={String(pageSize)}
            onChange={(v) => onPageSizeChange(Number(v))}
            options={PAGE_SIZES}
            className="h-8 w-[4.5rem]"
            contentClassName="min-w-[6rem]"
            searchPlaceholder="Rows…"
          />
        </div>
        <span className="whitespace-nowrap font-medium">
          Page {page} of {pageCount}
        </span>
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon-sm" className="hidden lg:inline-flex" onClick={() => onPageChange(1)} disabled={page <= 1} aria-label="First page">
            <ChevronsLeft />
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
            <ChevronLeft />
          </Button>
          <Button variant="outline" size="icon-sm" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount} aria-label="Next page">
            <ChevronRight />
          </Button>
          <Button variant="outline" size="icon-sm" className="hidden lg:inline-flex" onClick={() => onPageChange(pageCount)} disabled={page >= pageCount} aria-label="Last page">
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Client-side paging over an array. Returns the current slice and the props for <TablePagination>. */
export function paginate(items, page, pageSize) {
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const current = Math.min(page, pageCount);
  return { pageCount, page: current, rows: items.slice((current - 1) * pageSize, current * pageSize) };
}

// ── Confirmation dialog ──────────────────────────────────────────────────────
export function ConfirmDialog({ open, onOpenChange, title, description, confirmLabel, destructive = true, loading, onConfirm }) {
  return (
    <AlertDialog open={open} onOpenChange={(o) => !loading && onOpenChange(o)}>
      <AlertDialogContent>
        <div className="grid gap-2">
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <Button variant={destructive ? "destructive" : "default"} onClick={onConfirm} disabled={loading}>
            {loading && <LoaderCircle className="animate-spin" />}
            {confirmLabel}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function Spinner({ className }) {
  return <LoaderCircle className={cn("size-4 animate-spin", className)} />;
}
