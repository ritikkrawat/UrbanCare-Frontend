import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { ChartColumn, CircleCheck, Clock, Hourglass, MessageSquareWarning, RefreshCw } from "lucide-react";
import { api } from "../../lib/api";
import { cn } from "../../lib/utils";
import { formatNumber, STATUSES, timeAgo } from "../../lib/format";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Alert, Avatar, Skeleton } from "../../components/ui/misc";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/menu";
import { PageHeader, StatCard, StatusBadge, StatusDot } from "../../components/shared";

const RANGES = [
  { value: "7D", label: "7 days", period: "previous 7 days" },
  { value: "30D", label: "30 days", period: "previous 30 days" },
  { value: "90D", label: "90 days", period: "previous 90 days" },
  { value: "1Y", label: "12 months", period: "previous 12 months" },
];

const SERIES = [
  { key: "filed", label: "Filed", color: "hsl(var(--chart-1))" },
  { key: "resolved", label: "Resolved", color: "hsl(var(--chart-2))" },
];

const STATUS_FILL = {
  Pending: "bg-status-pending",
  "In Progress": "bg-status-progress",
  Resolved: "bg-status-resolved",
  Closed: "bg-status-closed",
};

const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

const axisTick = { fill: "hsl(var(--muted-foreground))", fontSize: 12 };

/** Tooltip: values lead, series names follow, keyed with a short line in the series colour. */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="grid min-w-[9rem] gap-1.5 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
      {label && <div className="font-medium">{label}</div>}
      {payload.map((p) => (
        <div key={p.dataKey} className="flex items-center gap-2">
          <span className="h-0.5 w-3 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          <span className="font-semibold tabular-nums">{formatNumber(p.value)}</span>
          <span className="text-muted-foreground">{p.name}</span>
        </div>
      ))}
    </div>
  );
}

function Legend({ items }) {
  return (
    <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
      {items.map((s) => (
        <span key={s.key} className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-3.5 rounded-full" style={{ background: s.color }} />
          {s.label}
        </span>
      ))}
    </div>
  );
}

function TrendCard({ trend }) {
  const [view, setView] = useState("chart");
  return (
    <Card className="lg:col-span-2">
      <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 space-y-0">
        <div className="grid gap-1.5">
          <CardTitle>Complaints filed and resolved</CardTitle>
          <CardDescription>Resolved counts the complaints filed in each period that are resolved now.</CardDescription>
          <Legend items={SERIES} />
        </div>
        <Tabs value={view} onValueChange={setView}>
          <TabsList className="h-8">
            <TabsTrigger value="chart" className="px-2.5 text-xs">Chart</TabsTrigger>
            <TabsTrigger value="table" className="px-2.5 text-xs">Table</TabsTrigger>
          </TabsList>
        </Tabs>
      </CardHeader>
      <CardContent>
        {trend.length === 0 ? (
          <p className="py-16 text-center text-sm text-muted-foreground">No complaints in this period.</p>
        ) : view === "chart" ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trend} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="hsl(var(--chart-grid))" />
                <XAxis dataKey="label" tickLine={false} axisLine={{ stroke: "hsl(var(--border))" }} tick={axisTick} minTickGap={24} tickMargin={8} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={axisTick} width={40} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: "hsl(var(--muted-foreground))", strokeWidth: 1 }} />
                {SERIES.map((s) => (
                  <Area
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    name={s.label}
                    stroke={s.color}
                    strokeWidth={2}
                    fill={s.color}
                    fillOpacity={0.1}
                    dot={false}
                    activeDot={{ r: 4, strokeWidth: 2, stroke: "hsl(var(--card))" }}
                  />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="max-h-72 overflow-auto rounded-md border">
            <Table>
              <TableHeader>
                <TableRow plain>
                  <TableHead>Period</TableHead>
                  <TableHead className="text-right">Filed</TableHead>
                  <TableHead className="text-right">Resolved</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {trend.map((t) => (
                  <TableRow key={t.label}>
                    <TableCell>{t.label}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(t.filed)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatNumber(t.resolved)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StatusCard({ breakdown, resolutionRate }) {
  const parts = STATUSES.map((s) => ({ status: s, count: breakdown[s] || 0 }));
  const total = parts.reduce((a, p) => a + p.count, 0);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Status</CardTitle>
        <CardDescription>Where complaints from this period stand now.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-6">
        <div>
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-muted-foreground">Resolution rate</span>
            <span className="text-3xl font-semibold tracking-tight">{resolutionRate}%</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-status-resolved/15">
            <div className="h-full rounded-full bg-status-resolved transition-[width] duration-500" style={{ width: `${resolutionRate}%` }} />
          </div>
        </div>

        {total === 0 ? (
          <p className="text-sm text-muted-foreground">No complaints in this period.</p>
        ) : (
          <div className="grid gap-4">
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={parts.map((p) => `${p.status}: ${p.count}`).join(", ")}>
              {parts.filter((p) => p.count > 0).map((p) => (
                <div key={p.status} className={cn("h-full first:rounded-l-full last:rounded-r-full", STATUS_FILL[p.status])} style={{ width: `${(p.count / total) * 100}%` }} title={`${p.status}: ${p.count}`} />
              ))}
            </div>
            <ul className="grid gap-2.5">
              {parts.map((p) => (
                <li key={p.status} className="flex items-center gap-2.5 text-sm">
                  <StatusDot status={p.status} className="size-2.5 rounded-sm" />
                  <span className="flex-1">{p.status}</span>
                  <span className="font-medium tabular-nums">{formatNumber(p.count)}</span>
                  <span className="w-10 text-right tabular-nums text-muted-foreground">{pct(p.count, total)}%</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function DepartmentCard({ breakdown }) {
  const data = Object.entries(breakdown || {})
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);
  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Complaints by category</CardTitle>
        <CardDescription>Most complaints first.</CardDescription>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">No complaints in this period.</p>
        ) : (
          <div style={{ height: data.length * 40 + 8 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }} barCategoryGap={12}>
                <XAxis type="number" hide allowDecimals={false} />
                <YAxis type="category" dataKey="name" width={180} tickLine={false} axisLine={false} tick={{ ...axisTick, fill: "hsl(var(--foreground))" }} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "hsl(var(--muted))" }} />
                <Bar dataKey="count" name="Complaints" fill="hsl(var(--chart-1))" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  <LabelList dataKey="count" position="right" offset={8} className="fill-foreground text-xs font-medium" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function OfficersCard({ officers }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Top officers</CardTitle>
        <CardDescription>Most complaints resolved.</CardDescription>
      </CardHeader>
      <CardContent>
        {officers.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No complaints assigned yet.</p>
        ) : (
          <ol className="grid gap-4">
            {officers.slice(0, 6).map((o, i) => {
              const rate = pct(o.resolvedCount || 0, o.assignedCount || 0);
              return (
                <li key={o._id || i} className="flex items-center gap-3">
                  <span className="w-4 text-sm font-medium tabular-nums text-muted-foreground">{i + 1}</span>
                  <Avatar name={o.name} />
                  <div className="grid min-w-0 flex-1 gap-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">{o.name}</span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {o.resolvedCount ?? 0}/{o.assignedCount ?? 0}
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-status-resolved/15" title={`${rate}% resolved`}>
                      <div className="h-full rounded-full bg-status-resolved" style={{ width: `${rate}%` }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

const Analytics = () => {
  const [range, setRange] = useState("30D");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await api(`/analytics?range=${range}`));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    load();
  }, [load]);

  const period = RANGES.find((r) => r.value === range)?.period;
  const delta = (value, upIsGood) =>
    value ? { text: `${value > 0 ? "↑" : "↓"} ${Math.abs(value)}%`, good: upIsGood === null ? null : (value > 0) === upIsGood } : null;

  const total = data?.totalComplaints ?? 0;
  const resolutionRate = pct(data?.resolved ?? 0, total);

  return (
    <div className="grid gap-6">
      <PageHeader icon={ChartColumn} title="Analytics" description="Trends, departments and how quickly complaints get resolved.">
        <Tabs value={range} onValueChange={setRange}>
          <TabsList>
            {RANGES.map((r) => (
              <TabsTrigger key={r.value} value={r.value}>{r.label}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Button variant="outline" size="icon" onClick={load} disabled={loading} aria-label="Refresh">
          <RefreshCw className={cn(loading && "animate-spin")} />
        </Button>
      </PageHeader>

      {error && (
        <Alert variant="destructive" title="Couldn't load analytics">
          {error}
        </Alert>
      )}

      {!data && loading ? (
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-96 rounded-xl lg:col-span-2" />
            <Skeleton className="h-96 rounded-xl" />
          </div>
        </div>
      ) : data ? (
        <div className={cn("grid gap-4 transition-opacity", loading && "opacity-60")}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Complaints filed"
              icon={MessageSquareWarning}
              tone="blue"
              value={formatNumber(total)}
              delta={delta(data.complaintsGrowth, null)}
              note={`vs ${period}`}
            />
            <StatCard
              label="Resolved"
              icon={CircleCheck}
              tone="emerald"
              value={formatNumber(data.resolved)}
              delta={delta(data.resolvedGrowth, true)}
              note={`vs ${period}`}
            />
            <StatCard
              label="Average time to resolve"
              icon={Hourglass}
              tone="violet"
              value={data.avgResolutionDays ? `${Number(data.avgResolutionDays).toFixed(1)} days` : "—"}
              note="From filing to resolved"
            />
            <StatCard
              label="Waiting for action"
              icon={Clock}
              tone="amber"
              value={formatNumber(data.pending)}
              note="Pending complaints from this period"
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <TrendCard trend={data.trend || []} />
            <StatusCard breakdown={data.statusBreakdown || {}} resolutionRate={resolutionRate} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            <DepartmentCard breakdown={data.departmentBreakdown} />
            <OfficersCard officers={data.topOfficers || []} />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Recent activity</CardTitle>
              <CardDescription>Complaints from this period, most recently updated first.</CardDescription>
            </CardHeader>
            <CardContent>
              {(data.recentActivity || []).length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">No activity in this period.</p>
              ) : (
                <ul className="divide-y">
                  {data.recentActivity.map((a, i) => (
                    <li key={`${a.registrationNumber}-${i}`} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-3 first:pt-0 last:pb-0">
                      <StatusBadge status={a.status} />
                      <Link to="/admin/complaints" className="font-mono text-xs font-medium hover:underline">
                        {a.registrationNumber || "—"}
                      </Link>
                      <span className="text-sm text-muted-foreground">{a.category}</span>
                      {a.officer && <span className="text-sm text-muted-foreground">· {a.officer}</span>}
                      <span className="ml-auto text-xs text-muted-foreground">{timeAgo(a.updatedAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
};

export default Analytics;
