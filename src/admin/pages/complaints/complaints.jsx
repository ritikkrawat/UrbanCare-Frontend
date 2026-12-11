import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import {
  Building, Camera, CircleCheck, Download, EllipsisVertical, Flag, Image as ImageIcon, Inbox, ListTree, Mail,
  Map as MapIcon, MapPin, MessageSquareDashed, MessagesSquare, MessageSquareWarning, Phone, RefreshCw, Search, Shapes,
  Timer, Trash2, UserRound, UserX, Video,
} from "lucide-react";
import { api } from "../../lib/api";
import { useShell } from "../../lib/shell";
import { cn } from "../../lib/utils";
import {
  downloadCsv, formatDate, formatDateTime, formatDuration, formatNumber, formatTime, plural, PRIORITIES, STATUSES, timeAgo,
} from "../../lib/format";
import {
  AGE_BANDS, ageBandOf, countActiveFilters, distinct, EMPTY_FILTERS, hasMedia, hasNoNotes, matchesFilters,
} from "../../lib/complaints";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Combobox } from "../../components/ui/combobox";
import { Field, Input, Textarea } from "../../components/ui/form-controls";
import { Avatar, Skeleton, Separator } from "../../components/ui/misc";
import { CellLine, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "../../components/ui/dialog";
import {
  Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "../../components/ui/menu";
import {
  categoryIconOf, CategoryIcon, ColumnPicker, ConfirmDialog, EmptyState, FilterBar, FilterDateRange, FilterSelect, PageHeader, paginate, PriorityLabel, priorityIconOf,
  SEARCH_CONTROL, Spinner, StatusBadge, StatusDot, statusDotClass, TablePagination,
} from "../../components/shared";
import { MediaGallery } from "../../components/media-gallery";

const statusOptions = STATUSES.map((s) => ({ value: s, label: s, dot: statusDotClass(s) }));
/** An officer as a dropdown row: round initials, the name, the department (and "inactive") under it. */
const officerOption = (o) => ({
  value: o._id,
  label: o.name,
  hint: `${o.department}${o.isActive === false ? " · inactive" : ""}`,
  mark: "person",
});

/** How long the complaint has been open, or how long it took when it was resolved. */
function ComplaintAge({ complaint: c }) {
  if (!c.createdAt) return null;
  const filed = new Date(c.createdAt).getTime();
  if ((c.status === "Resolved" || c.status === "Closed") && c.resolvedAt) {
    const took = formatDuration(new Date(c.resolvedAt).getTime() - filed);
    return (
      <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs text-pill-resolved-fg" title={`Resolved ${took} after it was filed`}>
        <CircleCheck className="size-3.5" />
        {took}
      </span>
    );
  }
  return (
    <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs text-muted-foreground" title={`Filed ${formatDateTime(c.createdAt)}`}>
      <Timer className="size-3.5" />
      {formatDuration(Date.now() - filed)}
    </span>
  );
}

/** Camera (or video) icon with the number of attached files. */
function MediaBadge({ images, videos }) {
  const photos = images?.length || 0;
  const clips = videos?.length || 0;
  if (!photos && !clips) return null;
  const Icon = photos ? Camera : Video;
  const label = [photos && plural(photos, "photo"), clips && plural(clips, "video")].filter(Boolean).join(", ");
  return (
    <span role="img" aria-label={label} title={label} className="relative mr-1.5 mt-1 inline-flex shrink-0 text-muted-foreground">
      <Icon className="size-4" />
      <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-none tabular-nums text-primary-foreground">
        {photos + clips}
      </span>
    </span>
  );
}

/** Priority · issue + category icon + age · complainant · mobile + media. */
function ComplaintCell({ complaint: c }) {
  const user = c.userId;
  const title = c.subCategory || c.category;
  return (
    <div className="flex items-center gap-3">
      <div className="w-20 shrink-0">
        <PriorityLabel priority={c.priority} />
      </div>
      <div className="grid w-56 gap-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold" title={title}>{title}</span>
          <CategoryIcon category={c.category} />
          <span className="ml-auto pl-1">
            <ComplaintAge complaint={c} />
          </span>
        </div>
        <CellLine icon={UserRound}>{user?.name || "Deleted user"}</CellLine>
        <div className="flex min-w-0 items-center justify-between gap-2">
          <CellLine icon={Phone}>{user?.mobile || "—"}</CellLine>
          <MediaBadge images={c.images} videos={c.videos} />
        </div>
      </div>
    </div>
  );
}

/** Latest admin note: when, what, and how many notes there are. */
function LatestNote({ notes }) {
  const count = notes?.length || 0;
  const last = count ? notes[count - 1] : null;
  return (
    <div className="flex w-[13.25rem] items-center gap-3">
      <div className="grid min-w-0 flex-1 gap-0.5 text-[12px]">
        {last ? (
          <>
            <span className="truncate">
              <span className="font-semibold text-primary">Admin</span>
              <span className="text-muted-foreground" title={formatDateTime(last.createdAt)}> · {timeAgo(last.createdAt)}</span>
            </span>
            <span className="truncate text-muted-foreground" title={last.text}>{last.text}</span>
          </>
        ) : (
          <span className="text-muted-foreground">No notes yet</span>
        )}
      </div>
      {count > 0 && (
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold tabular-nums text-foreground/80" title={plural(count, "note")}>
          <MessagesSquare className="size-4" />
          {count}
        </span>
      )}
    </div>
  );
}

// ── Detail row ───────────────────────────────────────────────────────────────
function Detail({ label, children, full }) {
  return (
    <div className={cn("grid gap-1", full && "sm:col-span-2")}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children || "—"}</dd>
    </div>
  );
}

function Section({ title, aside, children }) {
  return (
    <section className="grid gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold">{title}</h3>
        {aside && <span className="text-xs text-muted-foreground">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

// ── Complaint side panel ─────────────────────────────────────────────────────
function ComplaintSheet({ complaint: c, officers, onClose, onSaved, onDelete }) {
  const [status, setStatus] = useState(c.status);
  const [officer, setOfficer] = useState(c.assignedOfficer?._id || "");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const officerOptions = officers
    .filter((o) => o.isActive !== false || o._id === officer)
    .map(officerOption);

  const dirty = status !== c.status || officer !== (c.assignedOfficer?._id || "") || note.trim() !== "";
  const notes = [...(c.adminNotes || [])].reverse();
  const mediaCount = (c.images?.length || 0) + (c.videos?.length || 0);
  const user = c.userId;

  const save = async () => {
    setSaving(true);
    try {
      await api(`/complaint/${c._id}/status`, {
        method: "PATCH",
        body: { status, assignedOfficer: officer || undefined, note: note.trim() || undefined },
      });
      const now = new Date().toISOString();
      onSaved({
        ...c,
        status,
        assignedOfficer: officers.find((o) => o._id === officer) || c.assignedOfficer,
        adminNotes: note.trim() ? [...(c.adminNotes || []), { text: note.trim(), createdAt: now }] : c.adminNotes,
        resolvedAt: status === "Resolved" && !c.resolvedAt ? now : c.resolvedAt,
        updatedAt: now,
      });
      setNote("");
      toast.success(`${c.registrationNumber} updated`);
    } catch (err) {
      toast.error("Couldn't save the changes", { description: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-2xl">
        <SheetHeader>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <SheetTitle className="font-mono text-base">{c.registrationNumber}</SheetTitle>
            <StatusBadge status={c.status} />
            <PriorityLabel priority={c.priority} />
          </div>
          <SheetDescription>
            {c.category}
            {c.subCategory && ` · ${c.subCategory}`} · Filed {formatDateTime(c.createdAt)}
          </SheetDescription>
        </SheetHeader>

        <SheetBody className="grid content-start gap-7">
          <Section title="Photos and videos" aside={mediaCount ? plural(mediaCount, "file") : null}>
            <MediaGallery images={c.images} videos={c.videos} />
          </Section>

          <Section title="Description">
            <p className="whitespace-pre-wrap text-sm leading-relaxed">{c.description || "—"}</p>
          </Section>

          <Section title="Details">
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
              <Detail label="Complainant">{user?.name || <span className="text-muted-foreground">Deleted user</span>}</Detail>
              <Detail label="Email">
                {user?.email && <a className="underline-offset-4 hover:underline" href={`mailto:${user.email}`}>{user.email}</a>}
              </Detail>
              <Detail label="Mobile">
                {user?.mobile && <a className="underline-offset-4 hover:underline" href={`tel:${user.mobile}`}>{user.mobile}</a>}
              </Detail>
              <Detail label="Assigned officer">{c.assignedOfficer?.name}</Detail>
              <Detail label="Address" full>
                {[c.addressLine1, c.addressLine2, c.city, c.state, c.pincode].filter(Boolean).join(", ")}
              </Detail>
              {c.exactLocation && <Detail label="Landmark / exact location" full>{c.exactLocation}</Detail>}
              <Detail label="Last updated">{formatDateTime(c.updatedAt)}</Detail>
              {c.resolvedAt && <Detail label="Resolved">{formatDateTime(c.resolvedAt)}</Detail>}
            </dl>
          </Section>

          <Separator />

          <Section title="Update">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Status" htmlFor="cs-status">
                <Combobox id="cs-status" label="Status" value={status} onChange={setStatus} options={statusOptions} />
              </Field>
              <Field label="Assigned officer" htmlFor="cs-officer">
                <Combobox
                  id="cs-officer"
                  label="Assigned officer"
                  icon={UserRound}
                  value={officer}
                  onChange={setOfficer}
                  options={officerOptions}
                  placeholder="Choose an officer"
                  searchPlaceholder="Search officers…"
                  emptyText="No officers found."
                />
              </Field>
            </div>
            <Field label="Internal note" htmlFor="cs-note" hint="Only admins see notes. The citizen does not.">
              <Textarea id="cs-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note about this complaint…" />
            </Field>
          </Section>

          <Section title="Notes" aside={notes.length ? plural(notes.length, "note") : null}>
            {notes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No notes yet.</p>
            ) : (
              <ol className="grid gap-3">
                {notes.map((n, i) => (
                  <li key={n._id || i} className="glass-field rounded-lg border px-3 py-2.5">
                    <p className="whitespace-pre-wrap text-sm">{n.text}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </SheetBody>

        <SheetFooter>
          <Button variant="ghost" className="text-destructive hover:bg-destructive/10 hover:text-destructive sm:mr-auto" onClick={onDelete}>
            <Trash2 />
            Delete
          </Button>
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={save} disabled={!dirty || saving}>
            {saving && <Spinner />}
            Save changes
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

// ── Summary cards and quick filters ──────────────────────────────────────────
const STATUS_BAR = {
  Pending: "bg-status-pending",
  "In Progress": "bg-status-progress",
  Resolved: "bg-status-resolved",
  Closed: "bg-status-closed",
};

/** One status, as the CRM's stage tile: name, how many, and its share of all complaints. Click to filter by it. */
function StatusStat({ status, count, total, active, loading, onClick }) {
  const share = total ? count / total : 0;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "glass flex flex-col rounded-glass px-4 py-3.5 text-left outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-brand/60",
        active ? "ring-2 ring-brand/60" : "hover:ring-1 hover:ring-white dark:hover:ring-white/20"
      )}
    >
      <span className="flex items-center gap-2 text-[12px] font-medium text-ink-muted">
        <StatusDot status={status} />
        {status}
      </span>
      <span className="mt-auto block pt-1.5 text-[28px] font-extrabold leading-none tracking-[-0.03em] tabular-nums">
        {loading ? "–" : formatNumber(count)}
      </span>
      <span aria-hidden="true" className="mt-3 block h-1 overflow-hidden rounded-full bg-glass-rule" title={`${Math.round(share * 100)}% of all complaints`}>
        <span
          className={cn("block h-full rounded-full transition-[width] duration-500", STATUS_BAR[status])}
          style={{ width: `${count ? Math.max(2, Math.round(share * 100)) : 0}%` }}
        />
      </span>
    </button>
  );
}

// The CRM's alert colours: red for the oldest, then yellow, then purple.
const AGE_TONE = {
  "7d": "text-alert-red",
  "3d": "text-alert-yellow",
  "1d": "text-alert-purple",
};

/** Open complaints by how long they have waited, as the CRM's alerts card. Click a number to list them. */
function WaitingCard({ counts, active, onSelect, loading }) {
  return (
    <div className="glass col-span-2 flex flex-col rounded-glass px-4 py-3.5">
      <div className="text-[12px] font-medium text-ink-muted">Open and waiting</div>
      <div className="mt-auto flex gap-1 pt-1.5">
        {AGE_BANDS.map((b) => (
          <button
            key={b.key}
            type="button"
            aria-pressed={active === b.key}
            onClick={() => onSelect(active === b.key ? "" : b.key)}
            title={`Pending or in progress, filed ${b.label} ago`}
            className={cn(
              "-my-1 flex-1 rounded-lg px-1.5 py-1 text-left outline-none transition-colors first:-ml-1.5 hover:bg-glass-hover focus-visible:ring-2 focus-visible:ring-brand/60",
              active === b.key && "bg-glass-strong ring-2 ring-brand/60"
            )}
          >
            <span className={cn("block text-[26px] font-extrabold leading-none tracking-[-0.03em] tabular-nums", AGE_TONE[b.key])}>
              {loading ? "–" : formatNumber(counts[b.key] || 0)}
            </span>
            <span className="mt-1 block whitespace-nowrap text-[11.5px] font-medium text-ink-muted">{b.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// A chip's word (and icon) takes the colour of what it flags while it is off; on, it is the brand wash.
const CHIP_TONE = {
  red: "text-alert-red",
  gold: "text-alert-gold",
  purple: "text-alert-purple",
};

/** The CRM's filter chip: 32px, label then how many complaints match (all complaints). */
function QuickChip({ icon: Icon, tone, label, count, active, onClick }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "glass-field inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-[9px] border px-2 text-[12.5px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand/60",
        active ? "border-brand/50 bg-brand-wash text-brand-strong" : cn("text-ink hover:bg-glass-strong", CHIP_TONE[tone])
      )}
    >
      <Icon aria-hidden="true" className="size-3.5" />
      {label}
      <span className="tabular-nums text-ink-faint">{formatNumber(count)}</span>
    </button>
  );
}

/** One segment of the status control (the CRM's stage views): the open one is a raised pill. */
function StatusSeg({ active, onClick, children, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand/60",
        active ? "bg-glass-strong text-ink shadow-[0_2px_8px_-2px_rgba(0,0,0,0.12)]" : "text-ink-muted hover:text-ink"
      )}
    >
      {children}
      <span className={cn("tabular-nums", active ? "text-brand-strong" : "text-ink-faint")}>{count}</span>
    </button>
  );
}

// ── Columns ──────────────────────────────────────────────────────────────────
// The select box and the Complaint column are always shown. The rest can be switched on and off
// with the Columns button; the choice is saved in this browser.
//
// On xl screens and wider the outer columns stay put while the middle ones scroll sideways:
// select + complaint on the left, Status + Latest note (when shown) on the right. Right-hand
// widths are fixed so the offsets add up: Latest note is 15rem, so Status sits 15rem from the edge.
const PIN_LEFT = {
  select: "w-12 min-w-[3rem] pl-4 pr-0 xl:sticky xl:left-0 xl:z-10",
  complaint: "border-r border-r-glass-rule xl:sticky xl:left-12 xl:z-10 xl:border-r-0 xl:shadow-[inset_-1px_0_0_var(--glass-rule),6px_0_8px_-6px_rgba(28,25,23,0.16)]",
};

const PIN_EDGE_END = "xl:shadow-[inset_1px_0_0_var(--glass-rule),-6px_0_8px_-6px_rgba(28,25,23,0.16)]";

function rightPins(showStatus, showNote) {
  return {
    status: cn("w-[9rem] border-l border-l-glass-rule xl:sticky xl:z-10 xl:border-l-0", PIN_EDGE_END, showNote ? "xl:right-[15rem]" : "pr-4 xl:right-0"),
    note: cn("w-[15rem] pr-4 xl:sticky xl:right-0 xl:z-10", !showStatus && cn("border-l border-l-glass-rule xl:border-l-0", PIN_EDGE_END)),
  };
}

/** Status pill + when the complaint last changed. */
function StatusCell({ complaint: c }) {
  return (
    <div className="grid w-[7.25rem] justify-items-start gap-1">
      <StatusBadge status={c.status} />
      <span className="max-w-full truncate text-xs text-muted-foreground" title={`Last updated ${formatDateTime(c.updatedAt)}`}>
        Updated {timeAgo(c.updatedAt)}
      </span>
    </div>
  );
}

/** Photo and video counts with icons, or a dash. */
function MediaCounts({ images, videos }) {
  const photos = images?.length || 0;
  const clips = videos?.length || 0;
  if (!photos && !clips) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-3 whitespace-nowrap text-muted-foreground">
      {photos > 0 && (
        <span className="inline-flex items-center gap-1" title={plural(photos, "photo")}>
          <ImageIcon className="size-3.5" />
          <span className="tabular-nums text-foreground">{photos}</span>
        </span>
      )}
      {clips > 0 && (
        <span className="inline-flex items-center gap-1" title={plural(clips, "video")}>
          <Video className="size-3.5" />
          <span className="tabular-nums text-foreground">{clips}</span>
        </span>
      )}
    </span>
  );
}

const isDone = (c) => c.status === "Resolved" || c.status === "Closed";
const dash = <span className="text-muted-foreground">—</span>;

const COLUMNS = [
  {
    key: "reference",
    label: "Reference",
    cell: (c) => (
      <div className="grid gap-0.5 whitespace-nowrap">
        <span className="font-mono text-xs font-medium">{c.registrationNumber}</span>
        <span className="text-xs text-muted-foreground">{c.category || "—"}</span>
      </div>
    ),
  },
  {
    key: "location",
    label: "Location",
    cell: (c) => (
      <div className="grid gap-0.5 whitespace-nowrap">
        <CellLine icon={MapPin} className="text-sm text-foreground">{c.city || "—"}</CellLine>
        <span className="pl-5 text-xs text-muted-foreground">{[c.state, c.pincode].filter(Boolean).join(" · ")}</span>
      </div>
    ),
  },
  {
    key: "officer",
    label: "Officer",
    cell: (c) =>
      c.assignedOfficer ? (
        <div className="flex items-center gap-2 whitespace-nowrap">
          <Avatar name={c.assignedOfficer.name} className="size-7 text-[10px]" />
          <div className="grid leading-tight">
            <span>{c.assignedOfficer.name}</span>
            <span className="text-xs text-muted-foreground">{c.assignedOfficer.department}</span>
          </div>
        </div>
      ) : (
        <span className="whitespace-nowrap text-muted-foreground">Unassigned</span>
      ),
  },
  {
    key: "filed",
    label: "Filed",
    cell: (c) => (
      <div className="grid gap-0.5 whitespace-nowrap">
        <span>{formatDate(c.createdAt)}</span>
        <span className="text-xs text-muted-foreground">{formatTime(c.createdAt)}</span>
      </div>
    ),
  },
  {
    key: "email",
    label: "Complainant email",
    hiddenByDefault: true,
    cell: (c) =>
      c.userId?.email ? (
        <CellLine icon={Mail} className="max-w-[16rem] text-sm text-foreground" title={c.userId.email}>{c.userId.email}</CellLine>
      ) : (
        dash
      ),
  },
  {
    key: "address",
    label: "Address",
    hiddenByDefault: true,
    cell: (c) => {
      const line = [c.addressLine1, c.addressLine2].filter(Boolean).join(", ");
      return (
        <div className="grid w-56 gap-0.5">
          <span className="truncate" title={line}>{line || "—"}</span>
          {c.exactLocation && <span className="truncate text-xs text-muted-foreground" title={c.exactLocation}>{c.exactLocation}</span>}
        </div>
      );
    },
  },
  {
    key: "media",
    label: "Photos & videos",
    hiddenByDefault: true,
    cell: (c) => <MediaCounts images={c.images} videos={c.videos} />,
  },
  {
    key: "resolved",
    label: "Resolved",
    hiddenByDefault: true,
    cell: (c) =>
      isDone(c) && c.resolvedAt ? (
        <div className="grid gap-0.5 whitespace-nowrap">
          <span>{formatDate(c.resolvedAt)}</span>
          <span className="text-xs text-muted-foreground">in {formatDuration(new Date(c.resolvedAt) - new Date(c.createdAt))}</span>
        </div>
      ) : (
        dash
      ),
  },
  { key: "status", label: "Status", pinned: true, cell: (c) => <StatusCell complaint={c} /> },
  { key: "note", label: "Latest note", pinned: true, cell: (c) => <LatestNote notes={c.adminNotes} /> },
];

const COLUMNS_KEY = "adminComplaintColumns";
const DEFAULT_HIDDEN = COLUMNS.filter((col) => col.hiddenByDefault).map((col) => col.key);

/** Saved hidden columns. Columns added after the choice was saved get their default. */
function loadHiddenColumns() {
  try {
    const saved = JSON.parse(localStorage.getItem(COLUMNS_KEY) || "null");
    if (Array.isArray(saved?.hidden) && Array.isArray(saved?.known)) {
      return COLUMNS.filter((col) => (saved.known.includes(col.key) ? saved.hidden.includes(col.key) : col.hiddenByDefault)).map(
        (col) => col.key
      );
    }
  } catch {
    // Unreadable setting: use the defaults.
  }
  return DEFAULT_HIDDEN;
}

/**
 * Columns button: the shared column picker over the hidden-columns list kept for this page. Complaint
 * is always shown (locked); Select all off goes back to the default columns.
 */
const PICKER_COLUMNS = [{ key: "complaint", label: "Complaint", locked: true }, ...COLUMNS];
const DEFAULT_SHOWN = COLUMNS.filter((col) => !col.hiddenByDefault).map((col) => col.key);

function ColumnsMenu({ hidden, onChange }) {
  return (
    <ColumnPicker
      columns={PICKER_COLUMNS}
      visible={COLUMNS.filter((col) => !hidden.includes(col.key)).map((col) => col.key)}
      onChange={(shown) => onChange(COLUMNS.filter((col) => !shown.includes(col.key)).map((col) => col.key))}
      defaults={DEFAULT_SHOWN}
    />
  );
}

// ── Filter bar fields ────────────────────────────────────────────────────────
/** "All" first, then one row per value; `extra(value)` adds the row's mark (icon, initials…). */
const withAll = (values, extra = () => ({})) => [{ value: "", label: "All" }, ...values.map((v) => ({ value: v, label: v, ...extra(v) }))];
const priorityOptions = withAll(PRIORITIES, (p) => ({ icon: priorityIconOf(p) }));

// ── Page ─────────────────────────────────────────────────────────────────────
const Complaints = () => {
  const { refreshCounts } = useShell();
  const [searchParams, setSearchParams] = useSearchParams();
  const openId = searchParams.get("id");

  const [complaints, setComplaints] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [filters, setFilters] = useState(() => ({
    ...EMPTY_FILTERS,
    status: STATUSES.includes(searchParams.get("status")) ? searchParams.get("status") : "",
  }));
  const [hiddenColumns, setHiddenColumns] = useState(loadHiddenColumns);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [selected, setSelected] = useState([]);
  const [bulkStatus, setBulkStatus] = useState("");
  const [bulkSaving, setBulkSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [c, o] = await Promise.all([api("/complaints"), api("/officers")]);
      setComplaints(c.complaints || []);
      setOfficers(o.officers || []);
    } catch (err) {
      setLoadError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [filters, pageSize]);

  useEffect(() => {
    localStorage.setItem(COLUMNS_KEY, JSON.stringify({ hidden: hiddenColumns, known: COLUMNS.map((col) => col.key) }));
  }, [hiddenColumns]);

  const openComplaint = openId ? complaints.find((c) => c._id === openId) : null;

  useEffect(() => {
    if (!loading && openId && !openComplaint && !loadError) {
      toast.error("That complaint no longer exists.");
      setSearchParams({}, { replace: true });
    }
  }, [loading, openId, openComplaint, loadError, setSearchParams]);

  const setOpen = (id) => setSearchParams(id ? { id } : {}, { replace: true });

  /** Set one filter. A new category clears the sub-category; a new state clears the city. */
  const setFilter = useCallback((key, value) => {
    setFilters((prev) => {
      const next = { ...prev, [key]: value };
      if (key === "category" && value !== prev.category) next.subCategory = "";
      if (key === "state" && value !== prev.state) next.city = "";
      return next;
    });
  }, []);
  const toggleFilter = (key, value) => setFilter(key, filters[key] === value ? "" : value);
  const resetFilters = () => setFilters(EMPTY_FILTERS);
  const activeCount = countActiveFilters(filters);

  // Filter choices come from the complaints themselves. Sub-categories follow the chosen
  // category, cities the chosen state.
  const options = useMemo(() => {
    const inCategory = filters.category ? complaints.filter((c) => c.category === filters.category) : complaints;
    const inState = filters.state ? complaints.filter((c) => c.state === filters.state) : complaints;
    return {
      categories: withAll(distinct(complaints, (c) => c.category), (v) => ({ icon: categoryIconOf(v) })),
      subCategories: withAll(distinct(inCategory, (c) => c.subCategory)),
      states: withAll(distinct(complaints, (c) => c.state), () => ({ mark: "group" })),
      cities: withAll(distinct(inState, (c) => c.city), () => ({ mark: "group" })),
      // "" = all, "none" = unassigned, otherwise an officer id. Inactive officers are listed
      // too because they can still hold complaints.
      officers: [
        { value: "", label: "All" },
        { value: "none", label: "Unassigned", hint: "No officer yet", mark: "none" },
        ...[...officers].sort((a, b) => (a.name || "").localeCompare(b.name || "")).map(officerOption),
      ],
    };
  }, [complaints, officers, filters.category, filters.state]);

  // Counts over all complaints (not the filtered list), for the cards, tabs and chips.
  const counts = useMemo(() => {
    const now = Date.now();
    const today = new Date().toDateString();
    const n = { all: complaints.length, status: {}, age: {}, today: 0, high: 0, unassigned: 0, media: 0, noNotes: 0 };
    complaints.forEach((c) => {
      n.status[c.status] = (n.status[c.status] || 0) + 1;
      const band = ageBandOf(c, now);
      if (band) n.age[band] = (n.age[band] || 0) + 1;
      if (c.createdAt && new Date(c.createdAt).toDateString() === today) n.today += 1;
      if (c.priority === "High") n.high += 1;
      if (!c.assignedOfficer) n.unassigned += 1;
      if (hasMedia(c)) n.media += 1;
      if (hasNoNotes(c)) n.noNotes += 1;
    });
    return n;
  }, [complaints]);

  const filtered = useMemo(() => {
    const now = Date.now();
    return complaints.filter((c) => matchesFilters(c, filters, now));
  }, [complaints, filters]);

  const { rows, pageCount, page: currentPage } = paginate(filtered, page, pageSize);

  // Columns
  const shownColumns = COLUMNS.filter((col) => !hiddenColumns.includes(col.key));
  const pins = rightPins(!hiddenColumns.includes("status"), !hiddenColumns.includes("note"));
  const columnClass = (key) => pins[key];
  const columnCount = 2 + shownColumns.length;

  // Selection
  const pageIds = rows.map((c) => c._id);
  const selectedOnPage = pageIds.filter((id) => selected.includes(id)).length;
  const headerChecked = selectedOnPage === 0 ? false : selectedOnPage === pageIds.length ? true : "indeterminate";
  const toggleAll = () =>
    setSelected((prev) =>
      headerChecked === true ? prev.filter((id) => !pageIds.includes(id)) : [...new Set([...prev, ...pageIds])]
    );
  const toggleOne = (id) => setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const applyBulkStatus = async () => {
    if (!bulkStatus || selected.length === 0) return;
    setBulkSaving(true);
    try {
      await api("/complaints/bulk-status", { method: "PATCH", body: { ids: selected, status: bulkStatus } });
      setComplaints((prev) => prev.map((c) => (selected.includes(c._id) ? { ...c, status: bulkStatus } : c)));
      toast.success(`${plural(selected.length, "complaint")} set to ${bulkStatus}`);
      setSelected([]);
      setBulkStatus("");
      refreshCounts();
    } catch (err) {
      toast.error("Couldn't update the selected complaints", { description: err.message });
    } finally {
      setBulkSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api(`/complaint/${deleteTarget._id}`, { method: "DELETE" });
      setComplaints((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      setSelected((prev) => prev.filter((id) => id !== deleteTarget._id));
      if (openId === deleteTarget._id) setOpen(null);
      toast.success(`${deleteTarget.registrationNumber} deleted`);
      setDeleteTarget(null);
      refreshCounts();
    } catch (err) {
      toast.error("Couldn't delete the complaint", { description: err.message });
    } finally {
      setDeleting(false);
    }
  };

  const handleSaved = (updated) => {
    setComplaints((prev) => prev.map((c) => (c._id === updated._id ? updated : c)));
    refreshCounts();
  };

  const exportCsv = () => {
    downloadCsv(
      `complaints-${new Date().toISOString().slice(0, 10)}.csv`,
      ["Reg. no.", "Category", "Sub category", "Priority", "Status", "Complainant", "Email", "Mobile", "Address", "City", "State",
        "Pincode", "Assigned officer", "Filed", "Resolved", "Description", "Photo links", "Video links"],
      filtered.map((c) => [
        c.registrationNumber, c.category, c.subCategory, c.priority, c.status, c.userId?.name, c.userId?.email, c.userId?.mobile,
        [c.addressLine1, c.addressLine2].filter(Boolean).join(", "), c.city, c.state, c.pincode, c.assignedOfficer?.name,
        formatDate(c.createdAt), isDone(c) && c.resolvedAt ? formatDate(c.resolvedAt) : "", c.description,
        (c.images || []).join(" "), (c.videos || []).join(" "),
      ])
    );
  };

  const first = loading && complaints.length === 0;
  const subtitle = first
    ? "Loading complaints…"
    : `${plural(counts.all, "complaint")} · ${formatNumber(counts.today)} filed today · ${formatNumber(counts.age["7d"] || 0)} waiting 7+ days`;

  return (
    <div className="grid gap-4">
      <PageHeader icon={MessageSquareWarning} title="Complaints" description={subtitle}>
        <div className="relative w-full sm:w-72 xl:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint" />
          <Input
            value={filters.search}
            onChange={(e) => setFilter("search", e.target.value)}
            placeholder="Search reg. no., citizen, mobile or city…"
            aria-label="Search complaints"
            className={cn(SEARCH_CONTROL, "h-9")}
          />
        </div>
        <Button variant="glass" className="px-3" onClick={load} disabled={loading}>
          <RefreshCw className={cn(loading && "animate-spin")} />
          Refresh
        </Button>
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger asChild>
            <Button variant="glass" size="icon" aria-label="More actions">
              <EllipsisVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuItem onSelect={exportCsv} disabled={loading || filtered.length === 0}>
              <Download /> Export CSV ({formatNumber(filtered.length)})
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </PageHeader>

      {/* Status cards + waiting time */}
      <div className="grid grid-cols-2 gap-3.5 md:grid-cols-4 xl:grid-cols-6">
        {STATUSES.map((s) => (
          <StatusStat
            key={s}
            status={s}
            count={counts.status[s] || 0}
            total={counts.all}
            active={filters.status === s}
            loading={first}
            onClick={() => toggleFilter("status", s)}
          />
        ))}
        <WaitingCard counts={counts.age} active={filters.age} onSelect={(v) => setFilter("age", v)} loading={first} />
      </div>

      {/* Status tabs + quick filters + columns */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Status" className="flex flex-wrap gap-0.5 rounded-[11px] bg-glass-rule p-[3px]">
          {[["", "All", counts.all], ...STATUSES.map((s) => [s, s, counts.status[s] || 0])].map(([value, label, n]) => (
            <StatusSeg key={label} active={filters.status === value} onClick={() => setFilter("status", value)} count={first ? "–" : formatNumber(n)}>
              {label}
            </StatusSeg>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <QuickChip icon={Flag} tone="red" label="High priority" count={counts.high} active={filters.priority === "High"}
            onClick={() => toggleFilter("priority", "High")} />
          <QuickChip icon={UserX} tone="gold" label="Unassigned" count={counts.unassigned} active={filters.officer === "none"}
            onClick={() => toggleFilter("officer", "none")} />
          <QuickChip icon={Camera} label="Has media" count={counts.media} active={filters.media === "any"}
            onClick={() => toggleFilter("media", "any")} />
          <QuickChip icon={MessageSquareDashed} tone="purple" label="No notes" count={counts.noNotes} active={filters.notes === "none"}
            onClick={() => toggleFilter("notes", "none")} />
          <ColumnsMenu hidden={hiddenColumns} onChange={setHiddenColumns} />
        </div>
      </div>

      <Card className="overflow-hidden">
        <FilterBar onReset={resetFilters} activeCount={activeCount} matchCount={filtered.length} noun="complaint">
          <FilterDateRange
            id="cf-filed"
            label="Filed between"
            from={filters.filedFrom}
            to={filters.filedTo}
            onFromChange={(v) => setFilter("filedFrom", v)}
            onToChange={(v) => setFilter("filedTo", v)}
          />
          <FilterSelect id="cf-priority" label="Priority" icon={Flag}
            value={filters.priority} onChange={(v) => setFilter("priority", v)} options={priorityOptions} />
          <FilterSelect id="cf-category" label="Category" icon={Shapes} contentClassName="w-64"
            value={filters.category} onChange={(v) => setFilter("category", v)} options={options.categories} />
          <FilterSelect id="cf-subcategory" label="Sub-category" icon={ListTree} contentClassName="w-64"
            value={filters.subCategory} onChange={(v) => setFilter("subCategory", v)} options={options.subCategories} />
          <FilterSelect id="cf-officer" label="Officer" icon={UserRound} contentClassName="w-72"
            value={filters.officer} onChange={(v) => setFilter("officer", v)} options={options.officers}
            searchPlaceholder="Search officers…" emptyText="No officers found." />
          <FilterSelect id="cf-state" label="State" icon={MapIcon} contentClassName="w-56"
            value={filters.state} onChange={(v) => setFilter("state", v)} options={options.states} />
          <FilterSelect id="cf-city" label="City" icon={Building} contentClassName="w-56"
            value={filters.city} onChange={(v) => setFilter("city", v)} options={options.cities} />
        </FilterBar>

        {/* Bulk actions */}
        {selected.length > 0 && (
          <div role="status" className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-glass-rule bg-brand-wash/40 px-4 py-1.5 text-chip">
            <span className="font-semibold text-ink">{plural(selected.length, "complaint")} selected</span>
            <div className="flex flex-wrap items-center gap-2">
              <Combobox
                aria-label="New status for selected complaints"
                label="Set status"
                value={bulkStatus}
                onChange={setBulkStatus}
                options={statusOptions}
                placeholder="Set status…"
                className="h-7 w-[9.5rem] rounded-md text-chip"
              />
              <Button size="sm" onClick={applyBulkStatus} disabled={!bulkStatus || bulkSaving}>
                {bulkSaving && <Spinner />}
                Apply
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                Clear selection
              </Button>
            </div>
          </div>
        )}

        {loadError ? (
          <EmptyState icon={Inbox} title="Couldn't load complaints" description={loadError}>
            <Button variant="outline" className="mt-2" onClick={load}>Try again</Button>
          </EmptyState>
        ) : (
          <Table>
            <TableHeader>
              <TableRow plain>
                <TableHead className={PIN_LEFT.select}>
                  <Checkbox checked={headerChecked} onCheckedChange={toggleAll} aria-label="Select all on this page" disabled={rows.length === 0} />
                </TableHead>
                <TableHead className={PIN_LEFT.complaint}>Complaint</TableHead>
                {shownColumns.map((col) => (
                  <TableHead key={col.key} className={columnClass(col.key)}>{col.label}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {first ? (
                Array.from({ length: 8 }, (_, i) => (
                  <TableRow key={i} plain>
                    <TableCell className={PIN_LEFT.select}><Skeleton className="size-4" /></TableCell>
                    <TableCell className={PIN_LEFT.complaint}>
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-5 w-16" />
                        <div className="grid w-56 gap-2">
                          <Skeleton className="h-4 w-40" />
                          <Skeleton className="h-3 w-28" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                    </TableCell>
                    {shownColumns.map((col) => (
                      <TableCell key={col.key} className={columnClass(col.key)}><Skeleton className="h-4 w-20" /></TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow plain>
                  <TableCell colSpan={columnCount} className="p-0">
                    {complaints.length === 0 ? (
                      <EmptyState icon={Inbox} title="No complaints yet" description="Complaints filed by citizens will show up here." />
                    ) : (
                      <EmptyState icon={Search} title="No complaints match these filters">
                        <Button variant="outline" className="mt-2" onClick={resetFilters}>Clear filters</Button>
                      </EmptyState>
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((c) => (
                  <TableRow
                    key={c._id}
                    data-state={selected.includes(c._id) ? "selected" : undefined}
                    onClick={() => setOpen(c._id)}
                    className={cn("cursor-pointer", loading && "opacity-60")}
                  >
                    <TableCell className={PIN_LEFT.select} onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected.includes(c._id)} onCheckedChange={() => toggleOne(c._id)} aria-label={`Select ${c.registrationNumber}`} />
                    </TableCell>
                    <TableCell className={PIN_LEFT.complaint}>
                      <ComplaintCell complaint={c} />
                    </TableCell>
                    {shownColumns.map((col) => (
                      <TableCell key={col.key} className={columnClass(col.key)}>{col.cell(c)}</TableCell>
                    ))}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
        {!loadError && (
          <TablePagination
            page={currentPage}
            pageCount={pageCount}
            onPageChange={setPage}
            pageSize={pageSize}
            onPageSizeChange={setPageSize}
            total={filtered.length}
            selectedCount={selected.length}
          />
        )}
      </Card>

      {openComplaint && (
        <ComplaintSheet
          key={openComplaint._id}
          complaint={openComplaint}
          officers={officers}
          onClose={() => setOpen(null)}
          onSaved={handleSaved}
          onDelete={() => setDeleteTarget(openComplaint)}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete this complaint?"
        description={
          <>
            Complaint <span className="font-mono font-medium text-foreground">{deleteTarget?.registrationNumber}</span> will be
            permanently deleted, including its notes. This can't be undone.
          </>
        }
        confirmLabel="Delete complaint"
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
};

export default Complaints;
