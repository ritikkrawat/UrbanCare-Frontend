import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Ban, Ellipsis, Eye, Inbox, RefreshCw, Search, Trash2, UserCheck, Users as UsersIcon } from "lucide-react";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";
import { formatDate, formatNumber, plural } from "../../lib/format";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { Input } from "../../components/ui/form-controls";
import { Avatar, Badge, Skeleton } from "../../components/ui/misc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../../components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Tabs, TabsList, TabsTrigger,
} from "../../components/ui/menu";
import { ConfirmDialog, EmptyState, PageHeader, paginate, StatusBadge, TablePagination } from "../../components/shared";

function AccountBadge({ banned }) {
  return banned ? <Badge variant="destructive">Banned</Badge> : <Badge variant="secondary">Active</Badge>;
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
              <ul className="divide-y rounded-md border">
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
    <div className="grid gap-6">
      <PageHeader title="Users" description="Citizens registered on UrbanCare.">
        <Button variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={cn(loading && "animate-spin")} />
          Refresh
        </Button>
      </PageHeader>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            {[["all", "All"], ["active", "Active"], ["banned", "Banned"]].map(([value, label]) => (
              <TabsTrigger key={value} value={value}>
                {label}
                <span className="tabular-nums text-muted-foreground">{loading && !users.length ? "" : formatNumber(counts[value])}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, mobile, city…" aria-label="Search users" className="pl-8" />
        </div>
      </div>

      <Card className="overflow-hidden">
        {loadError ? (
          <EmptyState icon={Inbox} title="Couldn't load users" description={loadError}>
            <Button variant="outline" className="mt-2" onClick={load}>Try again</Button>
          </EmptyState>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-4">User</TableHead>
                <TableHead>Mobile</TableHead>
                <TableHead>City</TableHead>
                <TableHead className="text-right">Complaints</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead>Account</TableHead>
                <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading && users.length === 0 ? (
                Array.from({ length: 8 }, (_, i) => (
                  <TableRow key={i} className="hover:bg-transparent">
                    <TableCell className="pl-4"><div className="flex items-center gap-3"><Skeleton className="size-8 rounded-full" /><Skeleton className="h-4 w-40" /></div></TableCell>
                    {Array.from({ length: 6 }, (__, j) => <TableCell key={j}><Skeleton className="h-4 w-16" /></TableCell>)}
                  </TableRow>
                ))
              ) : rows.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={7} className="p-0">
                    {users.length === 0 ? (
                      <EmptyState icon={UsersIcon} title="No users yet" description="Citizens who register will show up here." />
                    ) : (
                      <EmptyState icon={Search} title="No users match" description="Try a different search or tab." />
                    )}
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((u) => (
                  <TableRow key={u._id} className={cn("cursor-pointer", loading && "opacity-60")} onClick={() => setViewTarget(u)}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} />
                        <div className="grid min-w-0 leading-tight">
                          <span className="truncate font-medium">{u.name}</span>
                          <span className="truncate text-xs text-muted-foreground">{u.email}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{u.mobile || "—"}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{u.city || u.district || "—"}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(u.complaintCount || 0)}</TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{formatDate(u.createdAt)}</TableCell>
                    <TableCell><AccountBadge banned={u.isBanned} /></TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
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
      </Card>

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
