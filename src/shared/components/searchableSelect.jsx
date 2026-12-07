import {
  Children, Fragment, isValidElement,
  useCallback, useEffect, useId, useMemo, useRef, useState,
} from "react";
import { createPortal } from "react-dom";
import "./searchableSelect.css";

/*
 * A drop-in replacement for <select> whose list has a search box.
 *
 *   <SearchableSelect name="state" className="form-select" value={state} onChange={handleChange}>
 *     <option value="">— Select State —</option>
 *     {states.map((s) => <option key={s} value={s}>{s}</option>)}
 *   </SearchableSelect>
 *
 * Takes the same props a controlled <select> is used with here (name, id, value, onChange,
 * onBlur, disabled, className, style) and the same <option> children. onChange and onBlur get
 * an event-like object, so handlers that read e.target.value / e.target.name keep working.
 * The page's select class styles the closed control; the open list is drawn in a portal so a
 * modal or a table with overflow: hidden cannot clip it.
 */

const textOf = (node) => {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (isValidElement(node)) return textOf(node.props.children);
  return "";
};

// <option> children (also inside arrays, fragments and <optgroup>) -> [{ value, label, disabled }]
const collectOptions = (children, out = []) => {
  Children.toArray(children).forEach((child) => {
    if (!isValidElement(child)) return;
    if (child.type === Fragment || child.type === "optgroup") {
      collectOptions(child.props.children, out);
    } else if (child.type === "option") {
      const label = textOf(child.props.children);
      out.push({
        value: child.props.value !== undefined ? String(child.props.value) : label, // like a native <option>
        label,
        disabled: Boolean(child.props.disabled),
      });
    }
  });
  return out;
};

const fakeEvent = (type, name, id, value) => {
  const target = { name, id, value };
  return { type, target, currentTarget: target, preventDefault() {}, stopPropagation() {}, persist() {} };
};

const GAP = 4;          // px between the control and the list
const MAX_HEIGHT = 320; // px, search box included
const MIN_WIDTH = 220;  // px, so short controls still get a usable search box

const SearchableSelect = ({
  name,
  id,
  value,
  defaultValue,
  onChange,
  onBlur,
  disabled = false,
  className = "",
  style,
  children,
  searchPlaceholder = "Search…",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
}) => {
  const options = useMemo(() => collectOptions(children), [children]);

  const controlled = value !== undefined;
  const [uncontrolledValue, setUncontrolledValue] = useState(
    defaultValue !== undefined ? String(defaultValue) : options[0]?.value ?? ""
  );
  const current = controlled ? String(value ?? "") : uncontrolledValue;
  // like a native select, show the first option when the value matches none
  const selected = options.find((o) => o.value === current) || options[0];

  const [open, setOpen]     = useState(false);
  const [query, setQuery]   = useState("");
  const [active, setActive] = useState(0);
  const [panel, setPanel]   = useState(null); // position and inherited styles of the open list

  const triggerRef = useRef(null);
  const panelRef   = useRef(null);
  const inputRef   = useRef(null);
  const listRef    = useRef(null);
  const listId     = useId();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? options.filter((o) => o.label.toLowerCase().includes(q)) : options;
  }, [options, query]);
  const activeIndex = Math.min(active, filtered.length - 1);

  const firstEnabled = (list, from = 0, step = 1) => {
    for (let i = from; i >= 0 && i < list.length; i += step) if (!list[i].disabled) return i;
    return -1;
  };

  const measure = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r  = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const below = vh - r.bottom - GAP - 8;
    const above = r.top - GAP - 8;
    const up    = below < 200 && above > below;
    const width = Math.min(Math.max(r.width, MIN_WIDTH), vw - 16);
    const cs    = window.getComputedStyle(el);
    setPanel({
      left: Math.min(Math.max(8, r.left), vw - width - 8),
      width,
      maxHeight: Math.max(120, Math.min(MAX_HEIGHT, up ? above : below)),
      ...(up ? { bottom: vh - r.top + GAP } : { top: r.bottom + GAP }),
      fontFamily: cs.fontFamily,
      fontSize: `${Math.max(13, parseFloat(cs.fontSize) || 14)}px`,
      // set on a page area (e.g. the admin layout) to colour the list to match
      accent: cs.getPropertyValue("--ss-accent").trim(),
      accentSoft: cs.getPropertyValue("--ss-accent-soft").trim(),
    });
  }, []);

  const openList = (initialQuery = "") => {
    if (disabled) return;
    const list = initialQuery
      ? options.filter((o) => o.label.toLowerCase().includes(initialQuery.toLowerCase()))
      : options;
    const sel = list.findIndex((o) => o.value === current);
    setQuery(initialQuery);
    setActive(sel >= 0 && !initialQuery ? sel : Math.max(0, firstEnabled(list)));
    measure();
    setOpen(true);
  };

  const close = (focusTrigger) => {
    if (focusTrigger) triggerRef.current?.focus();
    setOpen(false);
    setQuery("");
  };

  const choose = (opt) => {
    if (!opt || opt.disabled) return;
    if (!controlled) setUncontrolledValue(opt.value);
    if (opt.value !== current) onChange?.(fakeEvent("change", name, id, opt.value));
    close(true);
  };

  // focus the search box when the list opens
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // keep the list attached to the control while the page scrolls or resizes
  useEffect(() => {
    if (!open) return undefined;
    const onMove = (e) => {
      if (panelRef.current && e.target instanceof Node && panelRef.current.contains(e.target)) return;
      measure();
    };
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    return () => {
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    };
  }, [open, measure]);

  // a control that becomes disabled while open closes
  useEffect(() => {
    if (disabled && open) close(false);
  }, [disabled]); // eslint-disable-line react-hooks/exhaustive-deps

  // keep the highlighted option in view
  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeIndex]);

  // Focus left both the control and its list: close and report a blur, like a native select
  const handleBlur = (e) => {
    const next = e.relatedTarget;
    if (next && (triggerRef.current?.contains(next) || panelRef.current?.contains(next))) return;
    if (open) close(false);
    onBlur?.(fakeEvent("blur", name, id, current));
  };

  const handleTriggerKeyDown = (e) => {
    if (open) return;
    if (["ArrowDown", "ArrowUp", "Enter", " ", "F4"].includes(e.key)) {
      e.preventDefault();
      openList();
    } else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      openList(e.key); // start searching with the typed letter
    }
  };

  const handleSearchKeyDown = (e) => {
    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        const next = firstEnabled(filtered, activeIndex + 1, 1);
        if (next >= 0) setActive(next);
        break;
      }
      case "ArrowUp": {
        e.preventDefault();
        const prev = firstEnabled(filtered, activeIndex - 1, -1);
        if (prev >= 0) setActive(prev);
        break;
      }
      case "Enter":
        e.preventDefault();
        choose(filtered[activeIndex]);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        close(true);
        break;
      case "Tab":
        // hand focus back to the control; the browser then moves on from there
        close(true);
        break;
      default:
    }
  };

  const optionId = (i) => `${listId}-opt-${i}`;

  return (
    // display: contents, so the control sits in the layout exactly where the <select> was
    <span className="ss-root" onBlur={handleBlur}>
      <button
        ref={triggerRef}
        type="button"
        id={id}
        name={name}
        className={`ss-trigger ${className}`.trim()}
        style={style}
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        onMouseDown={(e) => { if (open) e.preventDefault(); }} // keep focus in the search box
        onClick={() => (open ? close(true) : openList())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="ss-trigger__value">{selected?.label ?? ""}</span>
        <svg className="ss-trigger__arrow" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="M6 8L1 3h10z" fill="currentColor" />
        </svg>
      </button>

      {open && panel && createPortal(
        <div
          ref={panelRef}
          className="ss-panel"
          style={{
            left: panel.left,
            width: panel.width,
            top: panel.top,
            bottom: panel.bottom,
            maxHeight: panel.maxHeight,
            fontFamily: panel.fontFamily,
            fontSize: panel.fontSize,
            ...(panel.accent && { "--ss-accent": panel.accent }),
            ...(panel.accentSoft && { "--ss-accent-soft": panel.accentSoft }),
          }}
          // clicks in the list must not take focus from the search box or reach page handlers
          onMouseDown={(e) => { if (e.target !== inputRef.current) e.preventDefault(); e.stopPropagation(); }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="ss-search">
            <svg className="ss-search__icon" width="14" height="14" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" />
            </svg>
            <input
              ref={inputRef}
              className="ss-search__input"
              value={query}
              onChange={(e) => {
                const q = e.target.value;
                setQuery(q);
                const list = q.trim()
                  ? options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()))
                  : options;
                setActive(Math.max(0, firstEnabled(list)));
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={searchPlaceholder}
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={filtered[activeIndex] ? optionId(activeIndex) : undefined}
              aria-label={ariaLabel ? `Search ${ariaLabel}` : "Search options"}
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <ul id={listId} ref={listRef} role="listbox" className="ss-list">
            {filtered.length ? filtered.map((o, i) => (
              <li
                key={`${o.value}\u0000${i}`}
                id={optionId(i)}
                data-index={i}
                role="option"
                aria-selected={o.value === current}
                aria-disabled={o.disabled || undefined}
                className={[
                  "ss-option",
                  i === activeIndex && "ss-option--active",
                  o.value === current && "ss-option--selected",
                  o.disabled && "ss-option--disabled",
                ].filter(Boolean).join(" ")}
                onMouseMove={() => { if (i !== activeIndex && !o.disabled) setActive(i); }}
                onClick={() => choose(o)}
              >
                {o.label}
              </li>
            )) : (
              <li className="ss-empty" role="presentation">No matches</li>
            )}
          </ul>
        </div>,
        document.body
      )}
    </span>
  );
};

export default SearchableSelect;
