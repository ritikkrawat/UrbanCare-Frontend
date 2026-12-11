import { useId, useRef, useState } from "react";
import * as PopoverPrimitive from "@radix-ui/react-popover";
import { Check, ChevronDown, CircleDashed, Search } from "lucide-react";
import { cn } from "../../lib/utils";
import { Avatar } from "./misc";

/*
 * The one dropdown of the admin panel, drawn as the CRM's picker card:
 *
 *   ┌───────────────────────────────┐
 *   │ ⚑ TEAM                      6 │  heading: the field's icon, its name, how many choices
 *   │ [🔍 Search team…            ] │  search box, once there are more than 5 choices
 *   │ (⚑) All                     ✓ │  the "All" row (value "") with its hint, then a rule
 *   │     Every team                │
 *   │ ───────────────────────────── │
 *   │ TK  Team Kanak                │  each choice: initials, an icon or a dot, the name,
 *   │ TR  Team Reetu                │  an optional line under it; the picked one in the
 *   └───────────────────────────────┘  brand wash with a tick
 *
 * options: [{ value, label, hint?, mark?: "person" | "group" | "none", icon?, dot?, disabled? }]
 *   mark "person" = round initials, "group" = square initials, "none" = a dashed circle;
 *   icon = a lucide icon in a soft circle; dot = a Tailwind bg class for a coloured dot.
 *   A slot is kept before every name only when some option has one, so plain lists stay plain.
 * `value` may be "" (the "All" row). `label` titles the card (falls back to aria-label);
 * `allHint` is the line under "All". The trigger reads the picked name; `icon` sits before it.
 */
const SLOT = "flex size-5 shrink-0 items-center justify-center";

function Mark({ option, fallbackIcon }) {
  if (option.mark === "person" || option.mark === "group") {
    return (
      <Avatar
        name={option.label}
        className={cn("size-5 text-[8.5px]", option.mark === "person" ? "rounded-full" : "rounded-[6px]")}
      />
    );
  }
  if (option.dot) {
    return (
      <span aria-hidden="true" className={SLOT}>
        <span className={cn("size-2 rounded-full", option.dot)} />
      </span>
    );
  }
  const Icon = option.icon ?? (option.mark === "none" ? CircleDashed : fallbackIcon);
  if (!Icon) return <span aria-hidden="true" className={SLOT} />;
  return (
    <span aria-hidden="true" className={cn(SLOT, "rounded-full bg-circle text-circle-foreground")}>
      <Icon className="size-3" />
    </span>
  );
}

export function Combobox({
  value,
  onChange,
  options,
  placeholder = "Select…",
  searchPlaceholder,
  emptyText = "Nothing to choose yet.",
  className,
  contentClassName,
  align = "start",
  id,
  disabled,
  invalid,
  icon: Icon,
  label,
  allHint,
  "aria-label": ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const list = useRef(null);
  const search = useRef(null);
  const listId = useId(); // the card's id, named by the trigger's aria-controls

  const heading = label ?? ariaLabel;
  const selected = options.find((o) => o.value === value);
  const all = options.find((o) => o.value === "");
  const choices = options.filter((o) => o.value !== "");
  const searchable = options.length > 5;
  const marked = options.some((o) => o.mark || o.icon || o.dot);
  const q = query.trim().toLowerCase();
  const shown = q ? choices.filter((o) => `${o.label} ${o.hint ?? ""}`.toLowerCase().includes(q)) : choices;

  const setOpenState = (next) => {
    setOpen(next);
    if (!next) setQuery(""); // the next open starts with the whole list
  };
  const choose = (next) => {
    onChange(next);
    setOpenState(false);
  };
  const focusOption = (where) => {
    const items = [...(list.current?.querySelectorAll('[role="option"]:not(:disabled)') ?? [])];
    const at = items.indexOf(document.activeElement);
    const next =
      where === "first" ? items[0] : where === "last" ? items.at(-1) : items[Math.min(items.length - 1, Math.max(0, at + where))];
    next?.focus();
  };

  const row = (o, isAll = false) => {
    const on = o.value === value;
    return (
      <button
        key={o.value || "__all__"}
        type="button"
        role="option"
        aria-selected={on}
        disabled={o.disabled}
        onClick={() => choose(o.value)}
        className={cn(
          "flex min-h-7 w-full items-center gap-2 rounded-md px-2 py-[3px] text-left text-chip outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-brand/35 disabled:cursor-default",
          on
            ? "bg-brand-wash text-brand-strong"
            : "text-ink hover:bg-glass-hover focus-visible:bg-glass-hover disabled:opacity-40 disabled:hover:bg-transparent"
        )}
      >
        {marked && <Mark option={o} fallbackIcon={isAll ? Icon : undefined} />}
        <span className="min-w-0 flex-1">
          <span className={cn("block truncate", on ? "font-semibold" : "font-medium")}>{o.label}</span>
          {o.hint && <span className="block truncate text-label font-normal leading-tight text-ink-muted">{o.hint}</span>}
        </span>
        {on && <Check aria-hidden="true" className="size-3.5 shrink-0" />}
      </button>
    );
  };

  const hasHints = Boolean(allHint) || options.some((o) => o.hint);

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={setOpenState} modal>
      <PopoverPrimitive.Trigger asChild disabled={disabled}>
        <button
          type="button"
          id={id}
          role="combobox"
          aria-label={ariaLabel}
          aria-controls={listId}
          aria-expanded={open}
          aria-haspopup="listbox"
          aria-invalid={invalid || undefined}
          className={cn(
            "flex h-8 w-full min-w-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-input bg-transparent pl-2.5 pr-2 text-left text-sm outline-none transition-colors hover:bg-glass-hover focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-destructive data-[state=open]:bg-glass-hover dark:bg-input/30",
            className
          )}
        >
          {Icon && <Icon aria-hidden="true" className="size-3.5 shrink-0 opacity-70" />}
          <span className={cn("min-w-0 flex-1 truncate", !selected && "text-muted-foreground")}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown aria-hidden="true" className="ml-auto size-4 shrink-0 opacity-60" />
        </button>
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          id={listId}
          align={align}
          sideOffset={6}
          collisionPadding={8}
          aria-label={heading ? `Choose ${heading}` : undefined}
          onOpenAutoFocus={(e) => {
            e.preventDefault(); // the search box, else the option held now
            requestAnimationFrame(() =>
              searchable
                ? search.current?.focus()
                : (
                    list.current?.querySelector('[aria-selected="true"]') ??
                    list.current?.querySelector('[role="option"]:not(:disabled)')
                  )?.focus()
            );
          }}
          onWheel={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          style={{ minWidth: "var(--radix-popover-trigger-width)" }}
          className={cn(
            "z-50 w-64 max-w-[calc(100vw-16px)] overflow-hidden rounded-xl border border-glass-line bg-glass-strong text-ink shadow-lg backdrop-blur-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=top]:slide-in-from-bottom-2",
            contentClassName
          )}
        >
          {heading && (
            <div className="flex items-center gap-2 border-b border-glass-rule px-3 py-1.5">
              {Icon && <Icon aria-hidden="true" className="size-3.5 shrink-0 text-link" />}
              <span className="flex-1 truncate text-[10.5px] font-semibold uppercase tracking-wide text-ink-muted">{heading}</span>
              <span className="text-label tabular-nums text-ink-faint">{choices.length}</span>
            </div>
          )}
          {searchable && (
            <div className="px-1 pt-1">
              <div className="relative">
                <Search aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-ink-faint" />
                <input
                  ref={search}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown") {
                      e.preventDefault();
                      focusOption("first");
                    } else if (e.key === "Enter") {
                      e.preventDefault();
                      const first = (q ? shown : options).find((o) => !o.disabled);
                      if (first) choose(first.value);
                    }
                  }}
                  placeholder={searchPlaceholder ?? `Search ${heading ? heading.toLowerCase() : ""}…`}
                  aria-label={`Search ${heading ? heading.toLowerCase() : "the list"}`}
                  className="h-7 w-full rounded-md border border-glass-line bg-glass-field pl-[30px] pr-2 text-chip outline-none placeholder:text-ink-faint focus:border-brand/50"
                />
              </div>
            </div>
          )}
          <div
            ref={list}
            role="listbox"
            aria-label={heading}
            className={cn("overflow-y-auto p-1", hasHints ? "max-h-80" : "max-h-64")}
            onKeyDown={(e) => {
              const move = { ArrowDown: 1, ArrowUp: -1, Home: "first", End: "last" }[e.key];
              if (move === undefined) return;
              e.preventDefault();
              focusOption(move);
            }}
          >
            {!q && all && row({ ...all, hint: all.hint ?? allHint }, true)}
            {!q && all && shown.length > 0 && <div className="mx-1.5 my-0.5 h-px bg-glass-rule" />}
            {shown.map((o) => row(o))}
            {shown.length === 0 && (q || !all) && (
              <p className="px-2 py-4 text-center text-label text-ink-muted">
                {q ? `Nothing matches “${query.trim()}”.` : emptyText}
              </p>
            )}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
