import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Download, Ellipsis, Eye, Image as ImageIcon, Inbox, RefreshCw, Search, Trash2, Video, X } from "lucide-react";
import { api } from "../../lib/api";
import { useShell } from "../../lib/shell";
import { cn } from "../../lib/utils";
import { downloadCsv, formatDate, formatDateTime, plural, PRIORITIES, STATUSES } from "../../lib/format";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Combobox } from "../../components/ui/combobox";
import { Field, Input, Textarea } from "../../components/ui/form-controls";
import { Skeleton, Separator } from "../../components/ui/misc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "../../components/ui/dialog";
import {
  Checkbox, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "../../components/ui/menu";
import { ConfirmDialog, EmptyState, PageHeader, paginate, PriorityLabel, Spinner, StatusBadge, TablePagination } from "../../components/shared";
import { MediaGallery } from "../../components/media-gallery";

const statusOptions = STATUSES.map((s) => ({ value: s, label: s }));
const officerLabel = (o) => `${o.name} — ${o.department}${o.isActive === false ? " (inactive)" : ""}`;

// ── Media count cell ─────────────────────────────────────────────────────────
function MediaCount({ images = [], videos = [] }) {
  const photos = images?.length || 0;
  const clips = videos?.length || 0;
  if (!photos && !clips) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="inline-flex items-center gap-3 text-muted-foreground">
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
function ComplaintSheet({ complaint: c, officers, onClose, onSaved }) {
  const [status, setStatus] = useState(c.status);
  const [officer, setOfficer] = useState(c.assignedOfficer?._id || "");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const officerOptions = officers
    .filter((o) => o.isActive !== false || o._id === officer)
    .map((o) => ({ value: o._id, label: officerLabel(o) }));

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
                <Combobox id="cs-status" value={status} onChange={setStatus} options={statusOptions} searchPlaceholder="Search status…" />
              </Field>
              <Field label="Assigned officer" htmlFor="cs-officer">
                <Combobox
                  id="cs-officer"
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
                  <li key={n._id || i} className="rounded-md border bg-muted/40 px-3 py-2.5">
                    <p className="whitespace-pre-wrap text-sm">{n.text}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(n.createdAt)}</p>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </SheetBody>

        <SheetFooter>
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

// ── Page ─────────────────────────────────────────────────────────────────────
const Complaints = () => {
  const { refreshCounts } = useShell();
  const [searchParams, setSearchParams] = useSearchParams();
  const openId = searchParams.get("id");

  const [complaints, setComplaints] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(() => (STATUSES.includes(searchParams.get("status")) ? searchParams.get("status") : ""));
  const [priority, setPriority] = useState("");
  const [category, setCategory] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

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
  }, [search, status, priority, category, dateFrom, dateTo, pageSize]);

  const openComplaint = openId ? complaints.find((c) => c._id === openId) : null;

  useEffect(() => {
    if (!loading && openId && !openComplaint && !loadError) {
      toast.error("That complaint no longer exists.");
      setSearchParams({}, { replace: true });
    }
  }, [loading, openId, openComplaint, loadError, setSearchParams]);

  const setOpen = (id) => setSearchParams(id ? { id } : {}, { replace: true });

  const categories = useMemo(
    () => [...new Set(complaints.map((c) => c.category).filter(Boolean))].sort(),
    [complaints]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const from = dateFrom ? new Date(dateFrom) : null;
    const to = dateTo ? new Date(`${dateTo}T23:59:59`) : null;
    return complaints.filter((c) => {
      if (q) {
        const haystack = [c.registrationNumber, c.category, c.subCategory, c.description, c.userId?.name, c.userId?.email, c.city, c.pincode]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (status && c.status !== status) return false;
      if (priority && c.priority !== priority) return false;
      if (category && c.category !== category) return false;
      const created = new Date(c.createdAt);
      if (from && created < from) return false;
      if (to && created > to) return false;
      return true;
    });
  }, [complaints, search, status, priority, category, dateFrom, dateTo]);

  const { rows, pageCount, page: currentPage } = paginate(filtered, page, pageSize);
  const filtersActive = search || status || priority || category || dateFrom || dateTo;

  const resetFilters = () => {
    setSearch("");
    setStatus("");
    setPriority("");
    setCategory("");
    setDateFrom("");
    setDateTo("");
  };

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
      ["Reg. no.", "Category", "Sub category", "Priority", "Status", "Complainant", "Email", "City", "State", "Pincode",
        "Assigned officer", "Filed", "Description", "Photo links", "Video links"],
      filtered.map((c) => [
        c.registrationNumber, c.category, c.subCategory, c.priority, c.status, c.userId?.name, c.userId?.email,
        c.city, c.state, c.pincode, c.assignedOfficer?.name, formatDate(c.createdAt), c.description,
        (c.images || []).join(" "), (c.videos || []).join(" "),
      ])
    );
  };

  return (
    <div className="grid gap-6">
      <PageHeader title="Complaints" description="Review complaints, assign officers and update their status.">
        <Button variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={cn(loading && "animate-spin")} />
          Refresh
        </Button>
        <Button variant="outline" onClick={exportCsv} disabled={loading || filtered.length === 0}>
          <Download />
          Export CSV
        </Button>
      </PageHeader>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reg. no., citizen, city…"
            aria-label="Search complaints"
            className="pl-8"
          />
        </div>
        <Combobox
          aria-label="Status"
          value={status}
          onChange={setStatus}
          options={[{ value: "", label: "All statuses" }, ...statusOptions]}
          className="w-[9.5rem]"
        />
        <Combobox
          aria-label="Priority"
          value={priority}
          onChange={setPriority}
          options={[{ value: "", label: "All priorities" }, ...PRIORITIES.map((p) => ({ value: p, label: p }))]}
          className="w-[9.5rem]"
        />
        <Combobox
          aria-label="Category"
          value={category}
          onChange={setCategory}
          options={[{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c, label: c }))]}
          className="w-[12rem]"
          contentClassName="w-64"
        />
        <div className="flex items-center gap-1.5">
          <Input type="date" aria-label="Filed from" value={dateFrom} max={dateTo || undefined} onChange={(e) => setDateFrom(e.target.value)} className="w-[9.5rem]" />
          <span className="text-sm text-muted-foreground">to</span>
          <Input type="date" aria-label="Filed until" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} className="w-[9.5rem]" />
        </div>
        {filtersActive && (
          <Button variant="ghost" onClick={resetFilters}>
            Reset
            <X />
          </Button>
        )}
      </div>

      {/* Bulk actions */}
      {selected.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2">
          <span className="text-sm font-medium">{plural(selected.length, "complaint")} selected</span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Combobox
              aria-label="New status for selected complaints"
              value={bulkStatus}
              onChange={setBulkStatus}
              options={statusOptions}
              placeholder="Set status…"
              className="h-8 w-[9.5rem]"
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

      <Card className="overflow-hidden">
        {loadError ? (
          <EmptyState icon={Inbox} title="Couldn't load complaints" description={loadError}>
            <Button variant="outline" className="mt-2" onClick={load}>Try again</Button>
          </EmptyState>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">
                  <Checkbox checked={headerChecked} onCheckedChange={toggleAll} aria-label="Select all on this page" disabled={rows.length === 0} />
                </TableHead>
                <TableHead>Complaint</TableHead>
                <TableHead>Complainant</TableHead>
                <TableHead>City</TableHead>
                <TableHead>Media</TableHead>
                <TableHead>Priority</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Officer</TableHead>
                <TableHead>Filed</TableHead>
                <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && complaints.length === 0 ? (
                Array.from({ length: 8 }, (_, i) => (
                  <TableRow key={i} className="hover:bg-transparent">
                    {Array.from({ length: 10 }, (__, j) => (
                      <TableCell key={j} className={j === 0 ? "pl-4" : undefined}>
                        <Skeleton className={cn("h-4", j === 0 ? "w-4" : j === 1 ? "w-36" : "w-20")} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={10} className="p-0">
                    {complaints.length === 0 ? (
                      <EmptyState icon={Inbox} title="No complaints yet" description="Complaints filed by citizens will show up here." />
                    ) : (
                      <EmptyState icon={Search} title="No complaints match these filters">
                        <Button variant="outline" className="mt-2" onClick={resetFilters}>Reset filters</Button>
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
                    <TableCell className="pl-4" onClick={(e) => e.stopPropagation()}>
                      <Checkbox checked={selected.includes(c._id)} onCheckedChange={() => toggleOne(c._id)} aria-label={`Select ${c.registrationNumber}`} />
                    </TableCell>
                    <TableCell className="max-w-[16rem]">
                      <div className="font-mono text-xs font-medium">{c.registrationNumber}</div>
                      <div className="truncate text-muted-foreground" title={`${c.category} · ${c.subCategory}`}>
                        {c.category}
                        {c.subCategory && ` · ${c.subCategory}`}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{c.userId?.name || <span className="text-muted-foreground">—</span>}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{c.city || "—"}</TableCell>
                    <TableCell><MediaCount images={c.images} videos={c.videos} /></TableCell>
                    <TableCell><PriorityLabel priority={c.priority} /></TableCell>
                    <TableCell><StatusBadge status={c.status} /></TableCell>
                    <TableCell className="whitespace-nowrap">
                      {c.assignedOfficer?.name || <span className="text-muted-foreground">Unassigned</span>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(c.createdAt)}</TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${c.registrationNumber}`}>
                            <Ellipsis />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onSelect={() => setOpen(c._id)}>
                            <Eye /> View details
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem destructive onSelect={() => setDeleteTarget(c)}>
                            <Trash2 /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        )}
      </Card>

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

      {openComplaint && (
        <ComplaintSheet
          key={openComplaint._id}
          complaint={openComplaint}
          officers={officers}
          onClose={() => setOpen(null)}
          onSaved={handleSaved}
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
