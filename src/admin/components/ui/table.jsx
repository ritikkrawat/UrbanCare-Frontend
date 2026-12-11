import * as React from "react";
import { cn } from "../../lib/utils";

/*
 * Data table.
 *
 * Borders and backgrounds sit on the cells, not the rows (`border-separate`), so a frozen
 * (`sticky`) cell keeps its own background and divider while the other columns scroll under it.
 * Row hover / selected colours are opaque for the same reason (--row-hover, --row-selected).
 *
 * Sizes are the CRM's: 13px rows at least 50px high, a 40px header in 11.5px semibold muted text,
 * sentence case (no capitals), 12px side padding, faint 8% ink dividers.
 */
export const Table = React.forwardRef(({ className, containerClassName, ...props }, ref) => (
  <div className={cn("relative w-full overflow-auto", containerClassName)}>
    <table ref={ref} className={cn("w-full caption-bottom border-separate border-spacing-0 text-left text-body", className)} {...props} />
  </div>
));
Table.displayName = "Table";

export const TableHeader = React.forwardRef(({ className, ...props }, ref) => (
  <thead ref={ref} className={className} {...props} />
));
TableHeader.displayName = "TableHeader";

export const TableBody = React.forwardRef(({ className, ...props }, ref) => (
  <tbody ref={ref} className={cn("[&>tr:last-child>td]:border-b-0", className)} {...props} />
));
TableBody.displayName = "TableBody";

/** `plain`: no hover colour (header, loading and empty rows). `data-state="selected"` tints the row. */
export const TableRow = React.forwardRef(({ className, plain, ...props }, ref) => (
  <tr ref={ref} className={cn(!plain && "group/row", className)} {...props} />
));
TableRow.displayName = "TableRow";

export const TableHead = React.forwardRef(({ className, ...props }, ref) => (
  <th
    ref={ref}
    className={cn(
      "h-10 whitespace-nowrap border-b border-glass-rule bg-row-head px-3 text-left align-middle text-[11.5px] font-semibold text-ink-muted",
      className
    )}
    {...props}
  />
));
TableHead.displayName = "TableHead";

export const TableCell = React.forwardRef(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      "h-[50px] border-b border-glass-rule bg-card px-3 py-2 align-middle transition-colors group-hover/row:bg-row-hover group-data-[state=selected]/row:bg-row-selected",
      className
    )}
    {...props}
  />
));
TableCell.displayName = "TableCell";

/** One line inside a stacked cell: small icon + muted text, cut with "…" when too long. */
export function CellLine({ icon: Icon, children, className, title }) {
  return (
    <span className={cn("flex min-w-0 items-center gap-1.5 text-chip leading-4 text-muted-foreground", className)} title={title}>
      {Icon && <Icon aria-hidden="true" className="size-3.5 shrink-0 opacity-75" />}
      <span className="truncate">{children}</span>
    </span>
  );
}
