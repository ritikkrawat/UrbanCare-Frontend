import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  Ban, Ellipsis, Eye, Inbox, Mail, MapPin, MessagesSquare, Phone, RefreshCw, Search, Trash2, UserCheck, Users as UsersIcon,
} from "lucide-react";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";
import { formatDate, formatNumber, plural, timeAgo } from "../../lib/format";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Avatar, Badge, Skeleton } from "../../components/ui/misc";
import { CellLine, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Tabs, TabsList, TabsTrigger,
} from "../../components/ui/menu";
import {
  ConfirmDialog, EmptyState, FilterBar, FilterField, FilterSearch, filterTabsListClass, filterTabsTriggerClass, PageHeader,
  paginate, StatusBadge, TablePagination,
} from "../../components/shared";

// Frozen columns on xl screens and wider (user on the left; account + actions on the right).
// Fixed right-hand widths so the offsets add up: actions 3rem → account sits 3rem from the edge.
const PIN = {
  user: "border-r border-r-glass-rule pl-4 xl:sticky xl:left-0 xl:z-10 xl:border-r-0 xl:shadow-[inset_-1px_0_0_var(--glass-rule),6px_0_8px_-6px_rgba(28,25,23,0.16)]",
  account: "w-[7rem] border-l border-l-glass-rule xl:sticky xl:right-12 xl:z-10 xl:border-l-0 xl:shadow-[inset_1px_0_0_var(--glass-rule),-6px_0_8px_-6px_rgba(28,25,23,0.16)]",
  actions: "w-12 px-2 xl:sticky xl:right-0 xl:z-10",
};

function AccountBadge({ banned }) {
  return banned ? <Badge variant="destructive">Banned</Badge> : <Badge variant="success">Active</Badge>;
}

function Info({ label, children }) {
  return (
    <div className="grid gap-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children || "—"}</dd>
    </div>
  );
}

function UserSheet({ user, onClose }) {
  const [complaints, setComplaints] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/user/${user._id}`)
      .then((d) => setComplaints(d.complaints || []))
      .catch((err) => setError(err.message));
  }, [user._id]);

  return (
    <Sheet open onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="sm:max-w-lg">
        <SheetHeader>
          <div className="flex items-center gap-3">
            <Avatar name={user.name} className="size-11 text-sm" />
            <div className="grid min-w-0 gap-1">
              <SheetTitle className="truncate">{user.name}</SheetTitle>
              <SheetDescription className="truncate">{user.email}</SheetDescription>
            </div>
          </div>
        </SheetHeader>
        <SheetBody className="grid content-start gap-7">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4">
            <Info label="Account"><AccountBadge banned={user.isBanned} /></Info>
            <Info label="Registered">{formatDate(user.createdAt)}</Info>
            <Info label="Mobile">{user.mobile}</Info>
            <Info label="Gender">{user.gender}</Info>
            <Info label="City">{user.city || user.district}</Info>
            <Info label="District">{user.district}</Info>
            <Info label="State">{user.state}</Info>
          </dl>

          <section className="grid gap-3">
            <h3 className="text-sm font-semibold">
              Complaints{complaints && <span className="font-normal text-muted-foreground"> · {complaints.length}</span>}
            </h3>
            {error ? (
              <p className="text-sm text-destructive">{error}</p>
            ) : complaints === null ? (
              <div className="grid gap-2">
                {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-12" />)}
              </div>
            ) : complaints.length === 0 ? (
              <p className="text-sm text-muted-foreground">This user hasn't filed any complaints.</p>
            ) : (
              <ul className="glass-field divide-y divide-glass-rule rounded-lg border">
                {complaints.map((c) => (
                  <li key={c._id}>
                    <Link
                      to={`/admin/complaints?id=${c._id}`}
                      className="flex items-center gap-3 px-3 py-2.5 transition-colors hover:bg-muted/50"
                    >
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

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const [viewTarget, setViewTarget] = useState(null);
  const [banTarget, setBanTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await api("/users");
      setUsers(data.users || []);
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
  }, [search, tab, pageSize]);

  const counts = useMemo(
    () => ({ all: users.length, active: users.filter((u) => !u.isBanned).length, banned: users.filter((u) => u.isBanned).length }),
    [users]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (tab === "active" && u.isBanned) return false;
      if (tab === "banned" && !u.isBanned) return false;
      if (!q) return true;
      return [u.name, u.email, u.mobile, u.city, u.district, u.state].filter(Boolean).join(" ").toLowerCase().includes(q);
    });
  }, [users, search, tab]);

  const { rows, pageCount, page: currentPage } = paginate(filtered, page, pageSize);

  const toggleBan = async () => {
    setWorking(true);
    try {
      const data = await api(`/user/${banTarget._id}/ban`, { method: "PATCH" });
      setUsers((prev) => prev.map((u) => (u._id === banTarget._id ? { ...u, isBanned: data.isBanned } : u)));
      toast.success(data.isBanned ? `${banTarget.name} is banned` : `${banTarget.name} can sign in again`);
      setBanTarget(null);
    } catch (err) {
      toast.error("Couldn't change the account", { description: err.message });
    } finally {
      setWorking(false);
    }
  };

  const remove = async () => {
    setWorking(true);
    try {
      await api(`/user/${deleteTarget._id}`, { method: "DELETE" });
      setUsers((prev) => prev.filter((u) => u._id !== deleteTarget._id));
      toast.success(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error("Couldn't delete the user", { description: err.message });
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="grid gap-4">
      <PageHeader icon={UsersIcon} title="Users" description="Citizens registered on UrbanCare.">
        <Button variant="glass" className="px-3" onClick={load} disabled={loading}>
          <RefreshCw className={cn(loading && "animate-spin")} />
          Refresh
        </Button>
      </PageHeader>

      <Card className="overflow-hidden">
        <FilterBar
          onReset={() => { setSearch(""); setTab("all"); }}
          activeCount={(search ? 1 : 0) + (tab !== "all" ? 1 : 0)}
          matchCount={filtered.length}
          noun="user"
        >
          <FilterField label="Account" className="min-w-0 flex-none">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList aria-label="Account" className={filterTabsListClass}>
                {[["all", "All"], ["active", "Active"], ["banned", "Banned"]].map(([value, label]) => (
                  <TabsTrigger key={value} value={value} className={filterTabsTriggerClass}>
                    {label}
                    <span className="tabular-nums text-ink-faint group-data-[state=active]:text-brand-strong">{loading && !users.length ? "" : formatNumber(counts[value])}</span>
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </FilterField>
          <FilterSearch id="uf-search" value={search} onChange={setSearch} placeholder="Name, email, mobile, city…" />
        </FilterBar>

        {loadError ? (
          <EmptyState icon={Inbox} title="Couldn't load users" description={loadError}>
            <Button variant="outline" className="mt-2" onClick={load}>Try again</Button>
          </EmptyState>
        ) : (
          <Table>
            <TableHeader>
              <TableRow plain>
                <TableHead className={PIN.user}>User</TableHead>
                <TableHead>Location</TableHead>
                <TableHead>Complaints</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className={PIN.account}>Account</TableHead>
                <TableHead className={PIN.actions}><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && users.length === 0 ? (
                Array.from({ length: 8 }, (_, i) => (
                  <TableRow key={i} plain>
                    <TableCell className={PIN.user}>
                      <div className="flex items-center gap-3">
                        <Skeleton className="size-9 rounded-full" />
                        <div className="grid w-60 gap-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-44" />
                          <Skeleton className="h-3 w-24" />
                        </div>
                      </div>
                    </TableCell>
                    {Array.from({ length: 3 }, (__, j) => <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>)}
                    <TableCell className={PIN.account}><Skeleton className="h-5 w-14" /></TableCell>
                    <TableCell className={PIN.actions} />
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow plain>
                  <TableCell colSpan={6} className="p-0">
                    {users.length === 0 ? (
                      <EmptyState icon={UsersIcon} title="No users yet" description="Citizens who register will show up here." />
                    ) : (
                      <EmptyState icon={Search} title="No users match" description="Try a different search or account filter." />
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((u) => (
                  <TableRow key={u._id} className={cn("cursor-pointer", loading && "opacity-60")} onClick={() => setViewTarget(u)}>
                    <TableCell className={PIN.user}>
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} className="size-9" />
                        <div className="grid w-60 gap-0.5">
                          <span className="truncate font-semibold" title={u.name}>{u.name}</span>
                          <CellLine icon={Mail} title={u.email}>{u.email}</CellLine>
                          <CellLine icon={Phone}>{u.mobile || "—"}</CellLine>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="grid gap-0.5 whitespace-nowrap">
                        <CellLine icon={MapPin} className="text-sm text-foreground">{u.city || u.district || "—"}</CellLine>
                        <span className="pl-5 text-xs text-muted-foreground">{u.state || ""}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span
                        className={cn("inline-flex items-center gap-1.5 tabular-nums", !u.complaintCount && "text-muted-foreground")}
                        title={plural(u.complaintCount || 0, "complaint")}
                      >
                        <MessagesSquare className="size-4 text-muted-foreground" />
                        {formatNumber(u.complaintCount || 0)}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="grid gap-0.5 whitespace-nowrap">
                        <span>{formatDate(u.createdAt)}</span>
                        <span className="text-xs text-muted-foreground">{timeAgo(u.createdAt)}</span>
                      </div>
                    </TableCell>
                    <TableCell className={PIN.account}><AccountBadge banned={u.isBanned} /></TableCell>
                    <TableCell className={PIN.actions} onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu modal={false}>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${u.name}`}>
                            <Ellipsis />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-40">
                          <DropdownMenuItem onSelect={() => setViewTarget(u)}><Eye /> View profile</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => setBanTarget(u)}>
                            {u.isBanned ? <><UserCheck /> Unban</> : <><Ban /> Ban</>}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem destructive onSelect={() => setDeleteTarget(u)}><Trash2 /> Delete</DropdownMenuItem>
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

      {viewTarget && <UserSheet key={viewTarget._id} user={viewTarget} onClose={() => setViewTarget(null)} />}

      <ConfirmDialog
        open={!!banTarget}
        onOpenChange={(o) => !o && setBanTarget(null)}
        title={banTarget?.isBanned ? `Unban ${banTarget?.name}?` : `Ban ${banTarget?.name}?`}
        description={
          banTarget?.isBanned
            ? "They will be able to sign in and file complaints again."
            : "They won't be able to sign in or file complaints until you unban them."
        }
        confirmLabel={banTarget?.isBanned ? "Unban" : "Ban user"}
        destructive={!banTarget?.isBanned}
        loading={working}
        onConfirm={toggleBan}
      />
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete ${deleteTarget?.name}?`}
        description={`Their account will be closed and they won't be able to sign in. ${
          deleteTarget?.complaintCount
            ? `The ${plural(deleteTarget.complaintCount, "complaint")} they filed will stay. `
            : ""
        }You can't undo this from the admin panel.`}
        confirmLabel="Delete user"
        loading={working}
        onConfirm={remove}
      />
    </div>
  );
};

export default Users;
