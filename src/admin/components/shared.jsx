import { useRef, useState } from "react";
import {
  ArrowDown, ArrowRight, ArrowUp, ChevronRight, Columns3, Droplets, HeartPulse, Lightbulb, LoaderCircle, PawPrint, Recycle, Search,
  Shapes, Siren, TrafficCone, Trees, Volume2, X,
} from "lucide-react";
import { cn } from "../lib/utils";
import { formatNumber, plural } from "../lib/format";
import { Button } from "./ui/button";
import { Card } from "./ui/card";
import { Combobox } from "./ui/combobox";
import { Input, Label } from "./ui/form-controls";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "./ui/dialog";
import {
  DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger,
  MenuSearch,
} from "./ui/menu";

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

/** The icon of a category or department (the same list), for dropdown rows and chips. */
export const categoryIconOf = (category) => CATEGORY_ICONS[category] || Shapes;

/** Small tinted icon chip for a category (its name is the tooltip). */
export function CategoryIcon({ category, className }) {
  const Icon = categoryIconOf(category);
  return (
    <span
      role="img"
      aria-label={category || "Category"}
      title={category}
      className={cn("inline-flex size-5 shrink-0 items-center justify-center rounded-md bg-circle text-circle-foreground", className)}
    >
      <Icon className="size-3" />
    </span>
  );
}

// ── Filter bar (top of a table card) ─────────────────────────────────────────
/**
 * The CRM's filter row: labelled filters side by side, no sideways scrolling. On a wide screen
 * (1280px+) they share one row; below that they wrap onto more rows rather than squeeze a word.
 * While `activeCount` > 0, a line underneath says how many `noun`s match (`matchCount`) and offers
 * "× Clear filters (n)"; with no filter on it's hidden.
 */
export function FilterBar({ children, onReset, activeCount = 0, matchCount, noun, className }) {
  return (
    <div className={cn("border-b border-glass-rule", className)}>
      <div className="flex flex-wrap items-end gap-3 px-4 pb-3 pt-3.5 xl:flex-nowrap">{children}</div>
      {/* Only while a filter is on: how many match + clear. */}
      {activeCount > 0 && (
        <div className="-mt-1 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 px-4 pb-2.5 text-chip">
          {matchCount !== undefined && (
            <span role="status" className="font-semibold tabular-nums text-ink">
              {plural(matchCount, noun)} {matchCount === 1 ? "matches" : "match"} these filters
            </span>
          )}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-ink-muted transition-colors hover:bg-muted hover:text-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <X className="size-3.5" />
              Clear filters <span className="tabular-nums">({activeCount})</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * A filter with its caption above it (STATUS, CATEGORY…): 10.5px, uppercase, faint, 4px above the
 * control, as in the CRM. Fields share the row equally: at least 10.5rem while the row can wrap,
 * 5rem on one row (1280px+). Pass `className="flex-none"` for one that keeps its own width (dates, tabs).
 */
export function FilterField({ label, htmlFor, className, children }) {
  const labelClass = "text-[10.5px] font-semibold uppercase leading-none tracking-[0.06em] text-ink-faint";
  return (
    <div className={cn("grid min-w-[10.5rem] flex-1 basis-0 content-start gap-1 xl:min-w-[5rem]", className)}>
      {htmlFor ? <Label htmlFor={htmlFor} className={labelClass}>{label}</Label> : <span className={labelClass}>{label}</span>}
      {children}
    </div>
  );
}

/**
 * Filter controls, the CRM's pickers: 32px, 10px radius, a grey edge, 12px ink text in normal weight,
 * the field's icon at 70%. A picker that narrows the list lights up in the brand wash.
 */
const FILTER_CONTROL =
  "glass-field h-8 rounded-[10px] border border-input bg-glass-field pl-2.5 pr-2 text-chip font-normal text-ink shadow-none hover:bg-glass-hover";
const FILTER_LIT = "border-brand-strong/40 bg-brand-wash font-semibold text-brand-strong hover:bg-brand-wash";

/** Labelled searchable dropdown for a filter bar. Takes Combobox props (value, onChange, options, icon…). */
export function FilterSelect({ id, label, className, value, allHint, ...comboboxProps }) {
  return (
    <FilterField label={label} htmlFor={id} className={className}>
      <Combobox
        id={id}
        label={label}
        allHint={allHint ?? `Every ${label.toLowerCase()}`}
        value={value}
        className={cn(
          FILTER_CONTROL,
          "gap-1.5 active:translate-y-0 data-[state=open]:bg-glass-hover [&_svg]:size-3.5",
          value && FILTER_LIT
        )}
        {...comboboxProps}
      />
    </FilterField>
  );
}

/** Labelled "from – to" pair of date inputs. */
export function FilterDateRange({ id, label, from, to, onFromChange, onToChange }) {
  const input = cn(FILTER_CONTROL, "w-[8.5rem] px-2 tabular-nums hover:bg-glass-field");
  return (
    <FilterField label={label} htmlFor={`${id}-from`} className="min-w-0 flex-none">
      <div className="flex items-center gap-1.5">
        <Input id={`${id}-from`} type="date" value={from} max={to || undefined} onChange={(e) => onFromChange(e.target.value)} className={input} />
        <span aria-hidden="true" className="text-ink-faint">–</span>
        <Input type="date" aria-label={`${label}, until`} value={to} min={from || undefined} onChange={(e) => onToChange(e.target.value)} className={input} />
      </div>
    </FilterField>
  );
}

/** The CRM's search box: a firmer surface and a visible edge, so it reads as a field at a glance. */
export const SEARCH_CONTROL =
  "h-8 rounded-[10px] border-ink-faint/40 bg-glass-strong pl-9 pr-3 text-[13px] text-ink shadow-none placeholder:text-ink-faint hover:border-ink-faint/60 focus-visible:border-glass-line focus-visible:ring-2 focus-visible:ring-brand/60";

/** Labelled search box for a filter bar. */
export function FilterSearch({ id, label = "Search", value, onChange, placeholder, className }) {
  return (
    <FilterField label={label} htmlFor={id} className={cn("min-w-[16rem] xl:min-w-[16rem]", className)}>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
        <Input id={id} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={SEARCH_CONTROL} />
      </div>
    </FilterField>
  );
}

/** Segmented tabs sized for a filter bar (label + count per tab). */
export const filterTabsListClass = "h-8 rounded-[10px] bg-glass-field p-[3px] shadow-none";
export const filterTabsTriggerClass = "h-[24px] rounded-[7px] px-2.5 text-chip font-semibold";

// ── Status & priority ────────────────────────────────────────────────────────
// Dots, share bars and charts use the validated status colours (--status-*).
const STATUS_DOT = {
  Pending: "bg-status-pending",
  "In Progress": "bg-status-progress",
  Resolved: "bg-status-resolved",
  Closed: "bg-status-closed",
};

/** The Tailwind class of a status's dot colour (for dropdown rows). */
export const statusDotClass = (status) => STATUS_DOT[status] || "bg-muted-foreground";

export function StatusDot({ status, className }) {
  return <span aria-hidden="true" className={cn("size-2 shrink-0 rounded-full", STATUS_DOT[status] || "bg-muted-foreground", className)} />;
}

// Pills are the CRM's stage chips: a low-saturation wash, its own text colour, a dot in that colour.
const STATUS_PILL = {
  Pending: "bg-pill-pending text-pill-pending-fg",
  "In Progress": "bg-pill-progress text-pill-progress-fg",
  Resolved: "bg-pill-resolved text-pill-resolved-fg",
  Closed: "bg-pill-closed text-pill-closed-fg",
};

export function StatusBadge({ status }) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-chip font-semibold",
        STATUS_PILL[status] || "bg-pill-none text-pill-none-fg"
      )}
    >
      <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
      {status || "—"}
    </span>
  );
}

const PRIORITY = {
  High: { icon: ArrowUp, className: "bg-pill-high text-pill-high-fg" },
  Medium: { icon: ArrowRight, className: "bg-pill-medium text-pill-medium-fg" },
  Low: { icon: ArrowDown, className: "bg-pill-low text-pill-low-fg" },
};

/** The arrow icon of a priority (for dropdown rows). */
export const priorityIconOf = (priority) => (PRIORITY[priority] || PRIORITY.Medium).icon;

/** The CRM's small pill: an 11px word on its wash. */
export function PriorityLabel({ priority }) {
  const p = PRIORITY[priority] || PRIORITY.Medium;
  const Icon = p.icon;
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-label font-semibold", p.className)}>
      <Icon className="size-3" />
      {priority || "—"}
    </span>
  );
}

// ── Page header ──────────────────────────────────────────────────────────────
/**
 * The page opens with its title, as in the CRM: the nav icon at 22px in the link orange, the title
 * at 22px bold, a 13px muted line under it, and the page's own controls at the right.
 */
export function PageHeader({ icon: Icon, title, description, children }) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
      <div className="flex min-w-0 items-start gap-2.5">
        {Icon && <Icon aria-hidden="true" strokeWidth={2.2} className="mt-[3px] size-[22px] shrink-0 text-link" />}
        <div className="min-w-0">
          <h1 className="text-[22px] font-bold leading-tight tracking-[-0.02em]">{title}</h1>
          {description && <p className="truncate text-[13px] text-ink-muted">{description}</p>}
        </div>
      </div>
      {children && <div className="flex shrink-0 flex-wrap items-center gap-2 lg:ml-auto">{children}</div>}
    </div>
  );
}

// ── Stat card ────────────────────────────────────────────────────────────────
// The icon circle: the neutral chip with an orange icon, or the wash of the status it counts.
const TONES = {
  chip: "bg-circle text-circle-foreground",
  pending: "bg-pill-pending text-pill-pending-fg",
  progress: "bg-pill-progress text-pill-progress-fg",
  resolved: "bg-pill-resolved text-pill-resolved-fg",
  closed: "bg-pill-closed text-pill-closed-fg",
  red: "bg-pill-high text-pill-high-fg",
  gold: "bg-pill-medium text-pill-medium-fg",
};

/**
 * The CRM's home card: a 32px icon circle and a 13.5px title (a chevron when the card leads
 * somewhere), then the number at 24px bold with its note under it, and the icon again, faint, in
 * the corner. `delta` = { text, good } colours the start of the note by whether the change is good.
 */
export function StatCard({ label, value, note, delta, icon: Icon, loading, tone = "chip", onClick }) {
  const t = TONES[tone] || TONES.chip;
  return (
    <Card
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onClick()) : undefined}
      className={cn(
        "group/stat relative overflow-hidden",
        onClick && "cursor-pointer transition-colors hover:bg-glass-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      )}
    >
      {Icon && (
        <Icon
          aria-hidden="true"
          strokeWidth={1.4}
          className="pointer-events-none absolute -bottom-4 -right-3 size-20 -rotate-12 text-brand opacity-[0.08]"
        />
      )}
      <div className="relative flex items-center gap-2.5 px-4 pt-3.5">
        {Icon && (
          <span aria-hidden="true" className={cn("flex size-8 shrink-0 items-center justify-center rounded-full", t)}>
            <Icon className="size-4" strokeWidth={2.1} />
          </span>
        )}
        <h2 className="min-w-0 flex-1 truncate text-[13.5px] font-semibold">{label}</h2>
        {onClick && (
          <ChevronRight
            aria-hidden="true"
            className="-mr-1 size-4 shrink-0 text-ink-muted transition-colors group-hover/stat:text-ink"
          />
        )}
      </div>
      <div className="relative flex flex-col px-4 pb-4 pt-3">
        <span className="text-[24px] font-bold leading-none tracking-[-0.03em] tabular-nums">
          {loading ? <span className="inline-block h-6 w-14 animate-pulse rounded-md bg-border-soft align-middle" /> : value}
        </span>
        {(note || delta) && (
          <span className="mt-1.5 text-[12px] text-ink-muted">
            {delta && !loading && (
              <span
                className={cn(
                  "font-semibold",
                  delta.good === null ? "text-ink" : delta.good ? "text-pill-resolved-fg" : "text-destructive"
                )}
              >
                {delta.text}{" "}
              </span>
            )}
            {note}
          </span>
        )}
      </div>
    </Card>
  );
}

// ── Empty state ──────────────────────────────────────────────────────────────
/** Every empty list says why it is empty, with a way out. */
export function EmptyState({ icon: Icon, title, description, children, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-1.5 px-6 py-12 text-center", className)}>
      {Icon && (
        <div className="mb-1.5 flex size-10 items-center justify-center rounded-full bg-circle text-circle-foreground">
          <Icon className="size-5" strokeWidth={2.1} />
        </div>
      )}
      <p className="text-[13.5px] font-semibold">{title}</p>
      {description && <p className="max-w-sm text-body text-ink-muted">{description}</p>}
      {children}
    </div>
  );
}

// ── Pagination ───────────────────────────────────────────────────────────────
const PAGE_SIZES = ["10", "15", "25", "50", "100"].map((n) => ({ value: n, label: `${n} per page` }));

/**
 * The bar under a list, as in the CRM: which rows these are and how many there are at the left;
 * rows per page, Previous and Next at the right. Sits inside the table's card, under the rows.
 */
export function TablePagination({ page, pageCount, onPageChange, pageSize, onPageSizeChange, total, selectedCount = 0, className }) {
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div
      className={cn(
        "flex min-h-11 flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-glass-rule px-4 py-1.5 text-chip text-ink-muted",
        className
      )}
    >
      <span className="tabular-nums">
        {selectedCount > 0
          ? `${formatNumber(selectedCount)} of ${formatNumber(total)} selected`
          : total === 0
          ? "0 of 0"
          : `${formatNumber(from)}–${formatNumber(to)} of ${formatNumber(total)}`}
      </span>
      <div className="flex items-center gap-2">
        <Combobox
          aria-label="Rows per page"
          label="Rows per page"
          value={String(pageSize)}
          onChange={(v) => onPageSizeChange(Number(v))}
          options={PAGE_SIZES}
          className="glass-field h-7 w-auto gap-1 rounded-md border-glass-line bg-glass-field px-2 text-chip [&_svg]:size-3.5"
          contentClassName="min-w-[9rem]"
          searchPlaceholder="Rows…"
          align="end"
        />
        <span className="hidden tabular-nums sm:inline">
          Page {page} of {pageCount}
        </span>
        <Button variant="ghost" size="xs" onClick={() => onPageChange(page - 1)} disabled={page <= 1}>
          Previous
        </Button>
        <Button variant="ghost" size="xs" onClick={() => onPageChange(page + 1)} disabled={page >= pageCount}>
          Next
        </Button>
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

// ── Column picker ────────────────────────────────────────────────────────────
/**
 * The CRM's column picker: a tick per column, a search box on top that narrows the list, and a locked
 * column ticked but not untickable. `columns` are { key, label, locked? }; `visible` the keys shown;
 * `onChange` gets the next keys. Select all (hidden while searching): ticked, every column; unticked,
 * back to `defaults` plus the locked ones.
 */
export function ColumnPicker({ columns, visible, onChange, defaults = [] }) {
  const [query, setQuery] = useState("");
  const search = useRef(null);
  const q = query.trim().toLowerCase();
  const shown = q ? columns.filter((c) => c.label.toLowerCase().includes(q)) : columns;
  const allOn = columns.every((c) => c.locked || visible.includes(c.key));
  const selectAll = (on) => onChange(columns.filter((c) => on || c.locked || defaults.includes(c.key)).map((c) => c.key));
  const keepOpen = (e) => e.preventDefault();
  return (
    <DropdownMenu modal={false} onOpenChange={(open) => !open && setQuery("")}>
      <DropdownMenuTrigger asChild>
        <Button variant="glass" size="icon" aria-label="Choose columns" title="Choose columns">
          <Columns3 />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-48"
        onOpenAutoFocus={(e) => {
          e.preventDefault(); // the search box takes the focus, not the menu
          search.current?.focus();
        }}
      >
        <DropdownMenuLabel>Show columns</DropdownMenuLabel>
        <MenuSearch inputRef={search} label="Search columns" placeholder="Search columns…" value={query} onChange={setQuery} />
        <DropdownMenuSeparator />
        {!q && (
          <>
            <DropdownMenuCheckboxItem className="font-semibold" checked={allOn} onCheckedChange={selectAll} onSelect={keepOpen}>
              Select all
            </DropdownMenuCheckboxItem>
            <DropdownMenuSeparator />
          </>
        )}
        {shown.map((c) => (
          <DropdownMenuCheckboxItem
            key={c.key}
            checked={c.locked || visible.includes(c.key)}
            disabled={c.locked}
            onCheckedChange={(on) => onChange(on ? [...visible, c.key] : visible.filter((k) => k !== c.key))}
            onSelect={keepOpen}
          >
            {c.label}
          </DropdownMenuCheckboxItem>
        ))}
        {!shown.length && <p className="px-2 py-1.5 text-sm text-ink-muted">No column matches “{query.trim()}”</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  );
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
        <div className="-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t border-glass-rule bg-muted/50 p-4 sm:flex-row sm:justify-end">
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <Button variant={destructive ? "destructive-solid" : "default"} onClick={onConfirm} disabled={loading}>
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
