import { useCallback, useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import {
  Building2, ChartColumn, ChevronDown, LayoutDashboard, LogOut, Menu, MessageSquareWarning, Monitor, Moon, PanelLeft,
  Settings, ShieldCheck, Sun, Users,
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

const navLinkClass = ({ isActive }) =>
  cn(
    "group flex h-9 items-center gap-3 rounded-xl px-3 text-sm text-sidebar-foreground transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground active:scale-[0.98] [&_svg]:size-4 [&_svg]:shrink-0",
    isActive && "bg-primary font-semibold text-primary-foreground shadow-md shadow-primary/25 hover:bg-primary hover:text-primary-foreground"
  );

/** Account menu. `card`: bottom of the sidebar; `bar`: top bar. */
function UserMenu({ variant = "card" }) {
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
        {variant === "bar" ? (
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-xl p-1 pr-2 text-left text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-muted"
          >
            <Avatar name={name} className="size-9" />
            <span className="hidden min-w-0 leading-tight sm:grid">
              <span className="truncate font-semibold">{name}</span>
              <span className="truncate text-xs text-muted-foreground">Admin</span>
            </span>
            <ChevronDown className="size-4 text-muted-foreground" />
          </button>
        ) : (
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-2xl border bg-card p-3 text-left text-sm shadow-sm transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Avatar name={name} className="size-10 text-sm" />
            <span className="grid min-w-0 flex-1 leading-tight">
              <span className="truncate font-semibold text-foreground">{name}</span>
              <span className="truncate text-xs text-muted-foreground">Admin{email && ` · ${email}`}</span>
            </span>
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={variant === "bar" ? "bottom" : "top"} align={variant === "bar" ? "end" : "start"} className="w-56">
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
      <div className="flex h-16 shrink-0 items-center gap-3 px-5">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md shadow-primary/30">
          <Building2 className="size-5" />
        </div>
        <div className="grid leading-tight">
          <span className="text-base font-bold text-sidebar-accent-foreground">UrbanCare</span>
          <span className="text-xs text-sidebar-muted">Admin</span>
        </div>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Admin">
        {NAV.map((group) => (
          <div key={group.label}>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">{group.label}</p>
            <ul className="grid gap-1">
              {group.items.map(({ to, label, icon: Icon, showPending }) => (
                <li key={to}>
                  <NavLink to={to} className={navLinkClass}>
                    <Icon />
                    {label}
                    {showPending && pending > 0 && (
                      <span
                        className="ml-auto min-w-6 rounded-full bg-primary px-1.5 py-0.5 text-center text-[11px] font-semibold tabular-nums text-primary-foreground group-[.active]:bg-primary-foreground group-[.active]:text-primary"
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

      <div className="grid gap-3 p-3">
        <NavLink to="/admin/settings" className={navLinkClass}>
          <Settings />
          Settings
        </NavLink>
        <UserMenu variant="card" />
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

const SIDEBAR_KEY = "adminSidebar"; // "open" | "collapsed" (wide screens only)

/** Admin shell: sidebar (a slide-in sheet on small screens), top bar, and the page. */
const AdminLayout = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(SIDEBAR_KEY) === "collapsed");
  const [pending, setPending] = useState(0);

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "collapsed" : "open");
  }, [collapsed]);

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
        <aside className={cn("sticky top-0 hidden h-screen w-64 shrink-0 border-r border-sidebar-border", !collapsed && "md:block")}>
          <SidebarNav pending={pending} />
        </aside>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" aria-describedby={undefined} className="w-64 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground sm:max-w-64">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SidebarNav pending={pending} />
          </SheetContent>
        </Sheet>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b bg-background/85 px-4 backdrop-blur sm:px-6">
            <Button variant="ghost" size="icon-sm" className="md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="hidden text-muted-foreground md:inline-flex"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Show sidebar" : "Hide sidebar"}
              aria-pressed={!collapsed}
            >
              <PanelLeft />
            </Button>
            <div className="ml-auto flex items-center gap-2">
              <ThemeMenu />
              <UserMenu variant="bar" />
            </div>
          </header>

          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
            <div className="w-full">
              <Outlet />
            </div>
          </main>
        </div>
      </div>
    </ShellContext.Provider>
  );
};

export default AdminLayout;
