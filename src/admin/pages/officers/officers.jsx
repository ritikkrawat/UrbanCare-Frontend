import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Building2, Ellipsis, Eye, Inbox, Mail, MapPin, MessagesSquare, Pencil, Phone, Plus, RefreshCw, Search, ShieldCheck, Trash2,
} from "lucide-react";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";
import { DEPARTMENTS, formatDate, formatNumber, plural, timeAgo } from "../../lib/format";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Combobox } from "../../components/ui/combobox";
import { Field, Input } from "../../components/ui/form-controls";
import { Alert, Avatar, Badge, Skeleton } from "../../components/ui/misc";
import { CellLine, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle,
} from "../../components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Tabs, TabsList, TabsTrigger,
} from "../../components/ui/menu";
import {
  categoryIconOf, CategoryIcon, ConfirmDialog, EmptyState, FilterBar, FilterField, FilterSearch, FilterSelect, filterTabsListClass,
  filterTabsTriggerClass, PageHeader, paginate, Spinner, StatusBadge, TablePagination,
} from "../../components/shared";

const departmentOptions = DEPARTMENTS.map((d) => ({ value: d, label: d, icon: categoryIconOf(d) }));

// Frozen columns on xl screens and wider (officer on the left; status + actions on the right).
// Fixed right-hand widths so the offsets add up: actions 3rem → status sits 3rem from the edge.
const PIN = {
  officer: "border-r border-r-glass-rule pl-4 xl:sticky xl:left-0 xl:z-10 xl:border-r-0 xl:shadow-[inset_-1px_0_0_var(--glass-rule),6px_0_8px_-6px_rgba(28,25,23,0.16)]",
  status: "w-[7rem] border-l border-l-glass-rule xl:sticky xl:right-12 xl:z-10 xl:border-l-0 xl:shadow-[inset_1px_0_0_var(--glass-rule),-6px_0_8px_-6px_rgba(28,25,23,0.16)]",
  actions: "w-12 px-2 xl:sticky xl:right-0 xl:z-10",
};

function ActiveBadge({ active }) {
  return active ? <Badge variant="success">Active</Badge> : <Badge variant="secondary">Inactive</Badge>;
}

// ── Add / edit ───────────────────────────────────────────────────────────────
function OfficerDialog({ officer, onClose, onSaved }) {
  const isEdit = !!officer;
  const [form, setForm] = useState({
    name: officer?.name || "",
    email: officer?.email || "",
    mobile: officer?.mobile || "",
    password: "",
    department: officer?.department || "",
    zone: officer?.zone || "",
    isActive: officer?.isActive ?? true,
  });
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [apiError, setApiError] = useState("");

  const errors = {
    name: !form.name.trim() && "Enter the officer's name.",
    email: !form.email.trim() ? "Enter an email address." : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim()) && "Enter a valid email address.",
    mobile: !/^\d{10}$/.test(form.mobile.trim()) && "Enter a 10-digit mobile number.",
    password: !isEdit && !form.password && "Set a password.",
    department: !form.department && "Choose a department.",
  };
  const err = (f) => (submitted ? errors[f] || "" : "");
  const set = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.values(errors).some(Boolean)) return;
    setSaving(true);
    setApiError("");
    try {
      const body = { ...form, name: form.name.trim(), email: form.email.trim(), mobile: form.mobile.trim(), zone: form.zone.trim() };
      if (isEdit && !body.password) delete body.password;
      const data = await api(isEdit ? `/officer/${officer._id}` : "/officer", { method: isEdit ? "PUT" : "POST", body });
      onSaved(data.officer, isEdit);
      toast.success(isEdit ? `${body.name} updated` : `${body.name} added`);
      onClose();
    } catch (error) {
      setApiError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && !saving && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit officer" : "Add officer"}</DialogTitle>
          <DialogDescription>
            {isEdit ? "Update the officer's details." : "Officers can be assigned to complaints in their department."}
          </DialogDescription>
        </DialogHeader>
        <form id="officer-form" onSubmit={submit} noValidate className="grid gap-4">
          {apiError && <Alert variant="destructive">{apiError}</Alert>}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="of-name" required error={err("name")}>
              <Input id="of-name" value={form.name} onChange={set("name")} aria-invalid={!!err("name")} autoFocus />
            </Field>
            <Field label="Email" htmlFor="of-email" required error={err("email")}>
              <Input id="of-email" type="email" value={form.email} onChange={set("email")} aria-invalid={!!err("email")} />
            </Field>
            <Field label="Mobile" htmlFor="of-mobile" required error={err("mobile")}>
              <Input id="of-mobile" inputMode="numeric" maxLength={10} value={form.mobile} onChange={set("mobile")} aria-invalid={!!err("mobile")} />
            </Field>
            <Field
              label="Password"
              htmlFor="of-password"
              required={!isEdit}
              error={err("password")}
              hint={isEdit ? "Leave blank to keep the current password." : undefined}
            >
              <Input id="of-password" type="password" autoComplete="new-password" value={form.password} onChange={set("password")} aria-invalid={!!err("password")} />
            </Field>
            <Field label="Department" htmlFor="of-department" required error={err("department")}>
              <Combobox
                id="of-department"
                label="Department"
                icon={Building2}
                value={form.department}
                onChange={(v) => setForm((p) => ({ ...p, department: v }))}
                options={departmentOptions}
                placeholder="Choose a department"
                searchPlaceholder="Search departments…"
                invalid={!!err("department")}
              />
            </Field>
            <Field label="Zone / ward" htmlFor="of-zone">
              <Input id="of-zone" value={form.zone} onChange={set("zone")} placeholder="e.g. North Zone, Ward 12" />
            </Field>
            {isEdit && (
              <Field label="Status" htmlFor="of-active" hint="Inactive officers can't be assigned new complaints.">
                <Combobox
                  id="of-active"
                  label="Status"
                  value={form.isActive ? "active" : "inactive"}
                  onChange={(v) => setForm((p) => ({ ...p, isActive: v === "active" }))}
                  options={[
                    { value: "active", label: "Active", hint: "Can be assigned complaints", dot: "bg-status-resolved" },
                    { value: "inactive", label: "Inactive", hint: "Keeps their complaints, gets no new ones", dot: "bg-ink-faint" },
                  ]}
                />
              </Field>
            )}
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
          <Button type="submit" form="officer-form" disabled={saving}>
            {saving && <Spinner />}
            {isEdit ? "Save changes" : "Add officer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Profile ──────────────────────────────────────────────────────────────────
function OfficerSheet({ officer, onClose }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/officer/${officer._id}/complaints`)
      .then((d) => setData({ stats: d.stats || {}, complaints: d.complaints || [] }))
      .catch((err) => setError(err.message));
  }, [officer._id]);

  const stats = data?.stats || {};

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-lg">
        <SheetHeader>
          <div className="flex items-center gap-3">
            <Avatar name={officer.name} className="size-11 text-sm" />
            <div className="grid min-w-0 gap-1">
              <SheetTitle className="truncate">{officer.name}</SheetTitle>
              <SheetDescription className="truncate">{officer.department}</SheetDescription>
            </div>
          </div>
        </SheetHeader>
        <SheetBody className="grid content-start gap-7">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
            {[
              ["Status", <ActiveBadge active={officer.isActive} />],
              ["Zone / ward", officer.zone],
              ["Email", officer.email],
              ["Mobile", officer.mobile],
              ["Joined", formatDate(officer.createdAt)],
            ].map(([label, value]) => (
              <div key={label} className="grid gap-1">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="truncate text-sm">{value || "—"}</dd>
              </div>
            ))}
          </dl>

          <section className="grid gap-3">
            <h3 className="text-sm font-semibold">Workload</h3>
            <div className="glass-field grid grid-cols-3 divide-x divide-glass-rule rounded-lg border">
              {[["Assigned", stats.total], ["Resolved", stats.resolved], ["Pending", stats.pending]].map(([label, value]) => (
                <div key={label} className="px-4 py-3">
                  <div className="text-[12px] text-ink-muted">{label}</div>
                  <div className="mt-1.5 text-[22px] font-bold leading-none tracking-[-0.03em] tabular-nums">{data ? formatNumber(value || 0) : <Skeleton className="h-7 w-8" />}</div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-3">
            <h3 className="text-sm font-semibold">Assigned complaints</h3>
            {error ? (
              <p className="text-sm text-destructive">{error}</p>
            ) : !data ? (
              <div className="grid gap-2">{Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
            ) : data.complaints.length === 0 ? (
              <p className="text-sm text-muted-foreground">No complaints assigned yet.</p>
            ) : (
              <ul className="glass-field divide-y divide-glass-rule rounded-lg border">
                {data.complaints.map((c) => (
                  <li key={c._id}>
                    <Link to={`/admin/complaints?id=${c._id}`} className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/50">
                      <div className="grid min-w-0 flex-1">
                        <span className="font-mono text-xs font-medium">{c.registrationNumber || c.complaintId}</span>
                        <span className="truncate text-sm text-muted-foreground">{c.category}</span>
                      </div>
                      <StatusBadge status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
const Officers = () => {
  const [officers, setOfficers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [editing, setEditing] = useState(null); // null | "new" | officer
  const [viewTarget, setViewTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await api("/officers");
      setOfficers(data.officers || []);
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
  }, [search, department, tab, pageSize]);

  const counts = useMemo(
    () => ({ all: officers.length, active: officers.filter((o) => o.isActive).length, inactive: officers.filter((o) => !o.isActive).length }),
    [officers]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return officers.filter((o) => {
      if (tab === "active" && !o.isActive) return false;
      if (tab === "inactive" && o.isActive) return false;
      if (department && o.department !== department) return false;
      if (!q) return true;
      return [o.name, o.email, o.mobile, o.department, o.zone].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [officers, search, department, tab]);

  const { rows, pageCount, page: currentPage } = paginate(filtered, page, pageSize);

  const handleSaved = (officer, isEdit) => {
    if (!officer) {
      load();
      return;
    }
    setOfficers((prev) =>
      isEdit ? prev.map((o) => (o._id === officer._id ? { ...o, ...officer } : o)) : [officer, ...prev]
    );
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api(`/officer/${deleteTarget._id}`, { method: "DELETE" });
      setOfficers((prev) => prev.filter((o) => o._id !== deleteTarget._id));
      toast.success(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error("Couldn't delete the officer", { description: err.message });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid gap-4">
      <PageHeader icon={ShieldCheck} title="Field officers" description="Officers who resolve complaints in each department.">
        <Button variant="glass" className="px-3" onClick={load} disabled={loading}>
          <RefreshCw className={cn(loading && "animate-spin")} />
          Refresh
        </Button>
        <Button size="cta" onClick={() => setEditing("new")}>
          <Plus />
          Add officer
        </Button>
      </PageHeader>

      <Card className="overflow-hidden">
        <FilterBar
          onReset={() => { setSearch(""); setDepartment(""); setTab("all"); }}
          activeCount={(search ? 1 : 0) + (department ? 1 : 0) + (tab !== "all" ? 1 : 0)}
          matchCount={filtered.length}
          noun="officer"
        >
          <FilterField label="Status" className="min-w-0 flex-none">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList aria-label="Status" className={filterTabsListClass}>
                {[["all", "All"], ["active", "Active"], ["inactive", "Inactive"]].map(([value, label]) => (
                  <TabsTrigger key={value} value={value} className={filterTabsTriggerClass}>
                    {label}
                    <span className="tabular-nums text-ink-faint group-data-[state=active]:text-brand-strong">{loading && !officers.length ? "" : formatNumber(counts[value])}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </FilterField>
          <FilterSelect
            id="of-filter-department"
            label="Department"
            icon={Building2}
            value={department}
            onChange={setDepartment}
            options={[{ value: "", label: "All" }, ...departmentOptions]}
            searchPlaceholder="Search departments…"
            contentClassName="w-64"
          />
          <FilterSearch id="of-filter-search" value={search} onChange={setSearch} placeholder="Name, email, mobile, zone…" />
        </FilterBar>

        {loadError ? (
          <EmptyState icon={Inbox} title="Couldn't load officers" description={loadError}>
            <Button variant="outline" className="mt-2" onClick={load}>Try again</Button>
          </EmptyState>
        ) : (
          <Table>
            <TableHeader>
              <TableRow plain>
                <TableHead className={PIN.officer}>Officer</TableHead>
                <TableHead>Department</TableHead>
                <TableHead>Zone / ward</TableHead>
                <TableHead>Assigned</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead className={PIN.status}>Status</TableHead>
                <TableHead className={PIN.actions}><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && officers.length === 0 ? (
                Array.from({ length: 8 }, (_, i) => (
                  <TableRow key={i} plain>
                    <TableCell className={PIN.officer}>
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-9 rounded-full" />
                        <div className="grid w-60 gap-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-44" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                    </TableCell>
                    {Array.from({ length: 4 }, (__, j) => <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>)}
                    <TableCell className={PIN.status}><Skeleton className="h-5 w-14" /></TableCell>
                    <TableCell className={PIN.actions} />
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow plain>
                  <TableCell colSpan={7} className="p-0">
                    {officers.length === 0 ? (
                      <EmptyState icon={ShieldCheck} title="No officers yet" description="Add officers so complaints can be assigned to them.">
                        <Button className="mt-2" onClick={() => setEditing("new")}><Plus /> Add officer</Button>
                      </EmptyState>
                    ) : (
                      <EmptyState icon={Search} title="No officers match" description="Try a different search, department or status." />
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((o) => (
                  <TableRow key={o._id} className={cn("cursor-pointer", loading && "opacity-60")} onClick={() => setViewTarget(o)}>
                    <TableCell className={PIN.officer}>
                      <div className="flex items-center gap-3">
                        <Avatar name={o.name} className="size-9" />
                        <div className="grid w-60 gap-0.5">
                          <span className="truncate font-semibold" title={o.name}>{o.name}</span>
                          <CellLine icon={Mail} title={o.email}>{o.email}</CellLine>
                          <CellLine icon={Phone}>{o.mobile || "—"}</CellLine>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2 whitespace-nowrap">
                        <CategoryIcon category={o.department} />
                        {o.department}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {o.zone ? <CellLine icon={MapPin} className="text-sm text-foreground">{o.zone}</CellLine> : <span className="text-muted-foreground">—</span>}
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn("inline-flex items-center gap-1.5 tabular-nums", !o.assignedCount && "text-muted-foreground")}
                        title={plural(o.assignedCount || 0, "assigned complaint")}
                      >
                        <MessagesSquare className="size-4 text-muted-foreground" />
                        {formatNumber(o.assignedCount || 0)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="grid gap-0.5 whitespace-nowrap">
                        <span>{formatDate(o.createdAt)}</span>
                        <span className="text-xs text-muted-foreground">{timeAgo(o.createdAt)}</span>
                      </div>
                    </TableCell>
                    <TableCell className={PIN.status}><ActiveBadge active={o.isActive} /></TableCell>
                    <TableCell className={PIN.actions} onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${o.name}`}>
                            <Ellipsis />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onSelect={() => setViewTarget(o)}><Eye /> View profile</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setEditing(o)}><Pencil /> Edit</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem destructive onSelect={() => setDeleteTarget(o)}><Trash2 /> Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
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
          />
        )}
      </Card>

      {editing && (
        <OfficerDialog
          key={editing === "new" ? "new" : editing._id}
          officer={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={handleSaved}
        />
      )}
      {viewTarget && <OfficerSheet key={viewTarget._id} officer={viewTarget} onClose={() => setViewTarget(null)} />}

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name}?`}
        description="The officer will be removed and unassigned from all their complaints. This can't be undone."
        confirmLabel="Delete officer"
        loading={deleting}
        onConfirm={remove}
      />
    </div>
  );
};

export default Officers;
