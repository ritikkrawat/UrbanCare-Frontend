import { useState } from "react";
import { Command } from "cmdk";
import { Check, ChevronDown, Search } from "lucide-react";
import { cn } from "../../lib/utils";
import { Button } from "./button";
import { Popover, PopoverContent, PopoverTrigger } from "./menu";

// Case-insensitive "contains" match on the option label, like the citizen side's
// searchable dropdowns. cmdk's default is a fuzzy match, which feels random here.
const containsFilter = (_value, search, keywords) =>
  (keywords || []).join(" ").toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0;

/**
 * Searchable dropdown (shadcn/ui "combobox": Popover + Command).
 * options: [{ value, label }]. `value` may be "" (e.g. an "All" option).
 * icon: optional lucide icon shown before the selected label (filter bars).
 */
export function Combobox({
  value,
  onChange,
  options,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  emptyText = "No matches.",
  className,
  contentClassName,
  align = "start",
  id,
  disabled,
  invalid,
  icon: Icon,
  "aria-label": ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <Button
          id={id}
          variant="outline"
          role="combobox"
          aria-expanded={open}
          aria-label={ariaLabel}
          aria-invalid={invalid || undefined}
          disabled={disabled}
          className={cn(
            "w-full justify-between px-3 font-normal",
            !selected && "text-muted-foreground",
            invalid && "border-destructive",
            className
          )}
        >
          <span className="flex min-w-0 items-center gap-2">
            {Icon && <Icon className="text-muted-foreground" />}
            <span className="truncate">{selected ? selected.label : placeholder}</span>
          </span>
          <ChevronDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        className={cn("w-[--radix-popover-trigger-width] min-w-[12rem] p-0", contentClassName)}
      >
        <Command filter={containsFilter} className="flex flex-col overflow-hidden">
          <div className="flex items-center gap-2 border-b px-3">
            <Search className="size-4 shrink-0 opacity-50" />
            <Command.Input
              placeholder={searchPlaceholder}
              className="flex h-9 w-full bg-transparent py-2 text-sm outline-none placeholder:text-muted-foreground"
            />
          </div>
          <Command.List className="max-h-64 overflow-y-auto overflow-x-hidden p-1">
            <Command.Empty className="py-6 text-center text-sm text-muted-foreground">{emptyText}</Command.Empty>
            {options.map((o) => (
              <Command.Item
                key={o.value}
                value={`opt:${o.value}`}
                keywords={[o.label]}
                onSelect={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                className="relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-none data-[disabled=true]:pointer-events-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground data-[disabled=true]:opacity-50"
              >
                <Check className={cn("size-4 shrink-0", value === o.value ? "opacity-100" : "opacity-0")} />
                <span className="truncate">{o.label}</span>
              </Command.Item>
            ))}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
