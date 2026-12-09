import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, CircleCheck, Clock, Inbox, LayoutDashboard, MessageSquareWarning, RefreshCw, TriangleAlert, Users } from "lucide-react";
import { api, session } from "../../lib/api";
import { cn } from "../../lib/utils";
import { formatDate, formatNumber, plural, timeAgo } from "../../lib/format";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Avatar, Skeleton } from "../../components/ui/misc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { Alert } from "../../components/ui/misc";
import { EmptyState, PageHeader, PriorityLabel, StatCard, StatusBadge } from "../../components/shared";

/** Ranked horizontal bars, one hue, value at the tip (largest first). */
function CategoryBars({ data }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <ul className="grid gap-3.5">
      {data.map((d) => (
        <li key={d.name} className="grid gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="truncate">{d.name}</span>
            <span className="tabular-nums font-medium">{formatNumber(d.count)}</span>
          </div>
          <div className="h-2 rounded-r bg-chart-1/10">
            <div className="h-2 rounded-r bg-chart-1 transition-[width] duration-500" style={{ width: `${(d.count / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

const Dashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [stats, recent, cats, users] = await Promise.all([
        api("/dashboard/stats"),
        api("/complaints/recent"),
        api("/dashboard/categories"),
        api("/users/recent"),
      ]);
      setData({
        stats: stats.data || stats,
        recent: recent.complaints || [],
        categories: [...(cats.categories || [])].sort((a, b) => b.count - a.count),
        users: users.users || [],
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const s = data?.stats || {};
  const first = loading && !data;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const showStatus = (status) => navigate(`/admin/complaints?status=${encodeURIComponent(status)}`);

  return (
    <div className="grid gap-6">
      <PageHeader icon={LayoutDashboard} title={`${greeting}, ${session.name()}`} description="Here is what is happening with complaints across UrbanCare.">
        <Button variant="outline" onClick={load} disabled={loading}>
          <RefreshCw className={cn(loading && "animate-spin")} />
          Refresh
        </Button>
      </PageHeader>

      {error && (
        <Alert variant="destructive" title="Couldn't load the dashboard">
          {error}
        </Alert>
      )}

      <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", loading && data && "opacity-60")}>
        <StatCard
          label="Total complaints"
          icon={MessageSquareWarning}
          tone="blue"
          onClick={() => navigate("/admin/complaints")}
          value={formatNumber(s.total)}
          note={`${formatNumber(s.todayNew)} filed today`}
          loading={first}
        />
        <StatCard
          label="Pending"
          icon={Clock}
          tone="amber"
          onClick={() => showStatus("Pending")}
          value={formatNumber(s.pending)}
          note="Not yet picked up"
          loading={first}
        />
        <StatCard
          label="In progress"
          icon={TriangleAlert}
          tone="sky"
          onClick={() => showStatus("In Progress")}
          value={formatNumber(s.inProgress)}
          note={`${plural(s.highPriority || 0, "high-priority complaint")} open`}
          loading={first}
        />
        <StatCard
          label="Resolved or closed"
          icon={CircleCheck}
          tone="emerald"
          onClick={() => showStatus("Resolved")}
          value={formatNumber(s.resolved)}
          note={`${formatNumber(s.todayResolved)} today`}
          loading={first}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 pb-3">
            <div className="grid gap-1">
              <CardTitle>Recent complaints</CardTitle>
              <CardDescription>The latest complaints filed by citizens.</CardDescription>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/admin/complaints">
                View all <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="px-0 pb-2">
            {first ? (
              <div className="grid gap-3 px-6 pb-4">
                {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-8" />)}
              </div>
            ) : (data?.recent.length ?? 0) === 0 ? (
              <EmptyState icon={Inbox} title="No complaints yet" className="py-10" />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow plain>
                    <TableHead className="pl-6">Complaint</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="pr-6 text-right">Filed</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.recent.slice(0, 8).map((c) => (
                    <TableRow key={c._id} className="cursor-pointer" onClick={() => navigate(`/admin/complaints?id=${c._id}`)}>
                      <TableCell className="pl-6">
                        <Link
                          to={`/admin/complaints?id=${c._id}`}
                          className="font-mono text-xs font-medium hover:underline"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {c.registrationNumber}
                        </Link>
                        <div className="text-muted-foreground">{c.category}</div>
                      </TableCell>
                      <TableCell><PriorityLabel priority={c.priority} /></TableCell>
                      <TableCell><StatusBadge status={c.status} /></TableCell>
                      <TableCell className="whitespace-nowrap pr-6 text-right text-muted-foreground">{formatDate(c.createdAt)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Complaints by category</CardTitle>
            <CardDescription>All complaints, most common first.</CardDescription>
          </CardHeader>
          <CardContent>
            {first ? (
              <div className="grid gap-4">
                {Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-7" />)}
              </div>
            ) : (data?.categories.length ?? 0) === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">No complaints yet.</p>
            ) : (
              <CategoryBars data={data.categories.slice(0, 8)} />
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4 space-y-0 pb-3">
          <div className="grid gap-1">
            <CardTitle>New users</CardTitle>
            <CardDescription>
              {first ? "Loading…" : `${plural(s.totalUsers || 0, "registered citizen")} in total.`}
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link to="/admin/users">
              View all <ArrowRight />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {first ? (
            <div className="grid gap-3">
              {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10" />)}
            </div>
          ) : (data?.users.length ?? 0) === 0 ? (
            <EmptyState icon={Users} title="No users yet" className="py-8" />
          ) : (
            <ul className="grid gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-3">
              {data.users.slice(0, 6).map((u) => (
                <li key={u._id} className="flex items-center gap-3">
                  <Avatar name={u.name} className="size-9" />
                  <div className="grid min-w-0 flex-1 leading-tight">
                    <span className="truncate text-sm font-medium">{u.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {u.email}
                      {(u.city || u.district) && ` · ${u.city || u.district}`}
                    </span>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground" title={formatDate(u.createdAt)}>
                    {timeAgo(u.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Dashboard;
