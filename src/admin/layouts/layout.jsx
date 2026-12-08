import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Building2, CalendarDays, ChartColumn, ChevronsUpDown, LayoutDashboard, LogOut, Menu, MessageSquareWarning,
  Monitor, Moon, Settings, ShieldCheck, Sun, Users,
} from "lucide-react";
import { cn } from "../lib/utils";
import { api, session } from "../lib/api";
import { ShellContext } from "../lib/shell";
import { useTheme } from "../lib/theme";
import { Button } from "../components/ui/button";
import { Avatar } from "../components/ui/misc";
import { Sheet, SheetContent, SheetTitle } from "../components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup,
  DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from "../components/ui/menu";

const NAV = [
  {
    label: "Overview",
    items: [
      { to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { to: "/admin/complaints", label: "Complaints", icon: MessageSquareWarning, showPending: true },
    ],
  },
  {
    label: "Manage",
    items: [
      { to: "/admin/users", label: "Users", icon: Users },
      { to: "/admin/officers", label: "Field officers", icon: ShieldCheck },
    ],
  },
  {
    label: "Insights",
    items: [{ to: "/admin/analytics", label: "Analytics", icon: ChartColumn }],
  },
];

const PAGE_TITLES = {
  "/admin/dashboard": "Dashboard",
  "/admin/complaints": "Complaints",
  "/admin/users": "Users",
  "/admin/officers": "Field officers",
  "/admin/analytics": "Analytics",
  "/admin/settings": "Settings",
};

const navLinkClass = ({ isActive }) =>
  cn(
    "group flex h-9 items-center gap-2.5 rounded-md px-2.5 text-sm text-sidebar-foreground transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0",
    isActive && "bg-primary font-medium text-primary-foreground shadow-sm shadow-primary/30 hover:bg-primary hover:text-primary-foreground"
  );

function UserMenu() {
  const navigate = useNavigate();
  const name = session.name();
  const email = session.email();

  const signOut = () => {
    session.clear();
    navigate("/admin/login", { replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-2 rounded-md p-1.5 text-left text-sm text-sidebar-accent-foreground transition-colors hover:bg-sidebar-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-sidebar-accent"
        >
          <Avatar name={name} className="rounded-md" />
          <span className="grid min-w-0 flex-1 leading-tight">
            <span className="truncate font-medium">{name}</span>
            <span className="truncate text-xs text-sidebar-muted">{email || "Administrator"}</span>
          </span>
          <ChevronsUpDown className="size-4 text-sidebar-muted" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuLabel className="font-normal">
          <div className="grid leading-tight">
            <span className="truncate font-medium">{name}</span>
            {email && <span className="truncate text-xs text-muted-foreground">{email}</span>}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate("/admin/settings")}>
          <Settings /> Settings
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SidebarNav({ pending }) {
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-sidebar-border px-4">
        <div className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm shadow-primary/40">
          <Building2 className="size-4" />
        </div>
        <div className="grid leading-tight">
          <span className="text-sm font-semibold text-sidebar-accent-foreground">UrbanCare</span>
          <span className="text-xs text-sidebar-muted">Admin panel</span>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto p-3" aria-label="Admin">
        {NAV.map((group) => (
          <div key={group.label}>
            <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">{group.label}</p>
            <ul className="grid gap-0.5">
              {group.items.map(({ to, label, icon: Icon, showPending }) => (
                <li key={to}>
                  <NavLink to={to} className={navLinkClass}>
                    <Icon />
                    {label}
                    {showPending && pending > 0 && (
                      <span
                        className="ml-auto min-w-5 rounded-full bg-amber-400 px-1.5 py-0.5 text-center text-[11px] font-semibold tabular-nums text-amber-950"
                        title={`${pending} pending`}
                      >
                        {pending}
                        <span className="sr-only"> pending</span>
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="grid gap-1 border-t border-sidebar-border p-3">
        <NavLink to="/admin/settings" className={navLinkClass}>
          <Settings />
          Settings
        </NavLink>
        <UserMenu />
      </div>
    </div>
  );
}

function ThemeMenu() {
  const { theme, resolved, setTheme } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label="Change theme">
          {resolved === "dark" ? <Moon /> : <Sun />}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-36">
        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="light"><Sun /> Light</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark"><Moon /> Dark</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system"><Monitor /> System</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Admin shell: sidebar (a slide-in sheet on small screens), top bar, and the page. */
const AdminLayout = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [pending, setPending] = useState(0);

  const refreshCounts = useCallback(async () => {
    try {
      const data = await api("/dashboard/stats");
      setPending((data.data || data).pending ?? 0);
    } catch {
      // The badge is optional; pages show their own errors.
    }
  }, []);

  useEffect(() => {
    refreshCounts();
  }, [refreshCounts]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <ShellContext.Provider value={{ pending, refreshCounts }}>
      <div className="flex min-h-screen bg-background">
        <aside className="sticky top-0 hidden h-screen w-60 shrink-0 border-r border-sidebar-border md:block">
          <SidebarNav pending={pending} />
        </aside>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" aria-describedby={undefined} className="w-64 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground sm:max-w-64">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SidebarNav pending={pending} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b bg-card/85 px-4 backdrop-blur sm:px-6">
            <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu />
            </Button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm">
              <span className="hidden text-muted-foreground sm:inline">Admin</span>
              <span className="hidden text-muted-foreground sm:inline">/</span>
              <span className="font-medium">{PAGE_TITLES[location.pathname] || "Admin"}</span>
            </nav>
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:flex">
                <CalendarDays className="size-4" />
                {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
              </span>
              <ThemeMenu />
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="mx-auto w-full max-w-7xl">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </ShellContext.Provider>
  );
};

export default AdminLayout;
