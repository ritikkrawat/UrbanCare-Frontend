import { ArrowDown, ArrowRight, ArrowUp, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, LoaderCircle } from "lucide-react";
import { cn } from "../lib/utils";
import { formatNumber } from "../lib/format";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Combobox } from "./ui/combobox";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "./ui/dialog";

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
export function PageHeader({ title, description, children }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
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
