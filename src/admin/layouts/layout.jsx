import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useMatch, useNavigate, useResolvedPath } from "react-router-dom";
import {
  Building2, ChartColumn, ChevronDown, LayoutDashboard, LogOut, MessageSquareWarning, Moon, PanelLeft, Settings,
  ShieldCheck, Sun, Users,
} from "lucide-react";
import { cn } from "../lib/utils";
import { api, session } from "../lib/api";
import { ShellContext } from "../lib/shell";
import { useTheme } from "../lib/theme";
import { Button } from "../components/ui/button";
import { Avatar } from "../components/ui/misc";
import { Sheet, SheetContent, SheetTitle } from "../components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, Tip,
} from "../components/ui/menu";

// The first group has no heading; the others do (as in the CRM).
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
    items: [
      { to: "/admin/analytics", label: "Analytics", icon: ChartColumn },
      { to: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

/*
 * Sidebar items, sized as in the CRM: 36px high, 9px radius, 13.5px ink text, 16px muted icons.
 * The page you are on is a solid orange pill (white text), so where you are is read from across
 * the room. Collapsed to icons, an item is a 32px square in the 48px rail.
 */
const itemClass = (collapsed, isActive) =>
  cn(
    "group relative flex h-9 w-full items-center gap-2.5 overflow-hidden rounded-[9px] px-2.5 text-left text-[13.5px] font-medium text-ink outline-none transition-[background-color,color,box-shadow] hover:bg-glass-hover hover:text-ink focus-visible:ring-2 focus-visible:ring-ring [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-ink-muted",
    collapsed && "mx-auto size-8 justify-center gap-0 p-2",
    isActive &&
      "bg-select font-semibold text-select-foreground shadow-[0_6px_14px_-9px_var(--select)] hover:bg-select hover:text-select-foreground [&>svg]:text-select-foreground"
  );

/** The pending count: a solid orange pill that turns inside out on the current page; a dot when collapsed. */
function CountBadge({ count, collapsed }) {
  if (!(count > 0)) return null;
  if (collapsed) {
    return <span aria-hidden="true" className="pointer-events-none absolute right-1 top-1 size-1.5 rounded-full bg-brand" />;
  }
  return (
    <span
      className="ml-auto flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-strong px-1.5 text-[10.5px] font-semibold tabular-nums text-white group-aria-[current=page]:bg-select-foreground group-aria-[current=page]:text-select"
      title={`${count} pending`}
    >
      {count}
      <span className="sr-only"> pending</span>
    </span>
  );
}

function NavItem({ item, pending, collapsed }) {
  const { to, label, icon: Icon, showPending } = item;
  // A plain string className (not NavLink's function form): the collapsed rail's tooltip trigger
  // merges classNames as strings and would turn a function into text.
  const { pathname } = useResolvedPath(to);
  const isActive = Boolean(useMatch({ path: pathname, end: false }));
  const link = (
    <NavLink to={to} className={itemClass(collapsed, isActive)} aria-label={collapsed ? label : undefined}>
      <Icon />
      <span className={cn("truncate", collapsed && "sr-only")}>{label}</span>
      {showPending && <CountBadge count={pending} collapsed={collapsed} />}
    </NavLink>
  );
  return <li>{collapsed ? <Tip label={label} side="right">{link}</Tip> : link}</li>;
}

/** The UrbanCare mark: the city icon on a burnt-orange tile, 34px as the CRM's logo (32px collapsed). */
function BrandMark({ className }) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-brand-strong text-white", className)}
    >
      <Building2 className="size-[18px]" strokeWidth={2.1} />
    </span>
  );
}

function SidebarNav({ pending, collapsed = false }) {
  const name = session.name();
  const email = session.email();
  return (
    <div className="sidebar-glow flex h-full flex-col bg-sidebar text-sidebar-foreground shadow-[inset_-1px_0_0_var(--glass-line)] backdrop-blur-[18px] backdrop-saturate-[1.1]">
      {/* The top bar's height, so the name and the bar sit on one line. */}
      <div className={cn("flex h-14 shrink-0 items-center", collapsed ? "justify-center px-2" : "px-3.5")}>
        <Link
          to="/admin/dashboard"
          className={cn("flex min-w-0 items-center gap-2.5 rounded-md p-2 outline-none focus-visible:ring-2 focus-visible:ring-ring", collapsed && "p-0")}
          aria-label={collapsed ? "UrbanCare admin" : undefined}
        >
          <BrandMark className={collapsed ? "size-8" : undefined} />
          {!collapsed && (
            <span className="grid min-w-0 text-left leading-tight">
              <span className="truncate text-[14px] font-bold tracking-tight">UrbanCare</span>
              <span className="truncate text-chip text-ink-muted">Admin</span>
            </span>
          )}
        </Link>
      </div>

      <nav className={cn("flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden pt-1", collapsed ? "px-0" : "px-1.5")} aria-label="Admin">
        {NAV.map((group, gi) => (
          <div key={group.label} className="relative flex w-full min-w-0 flex-col p-2">
            {gi > 0 &&
              (collapsed ? (
                <span aria-hidden="true" className="mx-auto mb-2 h-px w-5 bg-sidebar-border" />
              ) : (
                <p className="mt-1 flex h-8 items-center rounded-md px-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-ink-faint">
                  {group.label}
                </p>
              ))}
            <ul className="flex w-full min-w-0 flex-col gap-0.5">
              {group.items.map((item) => (
                <NavItem key={item.to} item={item} pending={pending} collapsed={collapsed} />
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className={cn("flex flex-col gap-2", collapsed ? "items-center p-2" : "p-3")}>
        <UserBlock collapsed={collapsed} name={name} email={email} />
      </div>
    </div>
  );
}

/**
 * Who is signed in, at the foot of the sidebar (as in the CRM): a card with the avatar, name and
 * email. Not a menu — Sign out lives in the top bar's account menu, Settings in the sidebar.
 */
function UserBlock({ collapsed, name, email }) {
  if (collapsed) {
    return (
      <Tip label={name} side="right">
        <span className="flex size-8 items-center justify-center rounded-full">
          <Avatar name={name} className="size-8" />
        </span>
      </Tip>
    );
  }
  return (
    <div className="glass-field flex h-14 w-full items-center gap-2.5 rounded-xl border px-2.5 shadow-[0_6px_16px_-12px_rgba(40,30,20,0.4)]">
      <Avatar name={name} className="size-10 text-[12px]" />
      <span className="grid min-w-0 flex-1 leading-tight">
        <span className="truncate text-[13px] font-semibold text-ink">{name}</span>
        <span className="truncate text-chip text-ink-muted">Admin{email && ` · ${email}`}</span>
      </span>
    </div>
  );
}

/** The top bar's account menu: the avatar, name and role; open, who you are and Sign out. */
function UserMenu({ name, email }) {
  const navigate = useNavigate();

  const signOut = () => {
    session.clear();
    navigate("/admin/login", { replace: true });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-11 gap-2 rounded-full py-0.5 pl-0.5 pr-2" aria-label="User menu">
          <Avatar name={name} className="size-10 text-[12px]" />
          <span className="hidden max-w-40 text-left leading-tight sm:block">
            <span className="block truncate text-[13px] font-semibold text-ink">{name}</span>
            <span className="block truncate text-[11px] font-normal text-ink-muted">Admin</span>
          </span>
          <ChevronDown aria-hidden="true" className="size-4 text-ink-muted" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-52">
        <DropdownMenuLabel className="grid leading-tight">
          <span className="truncate text-sm font-medium text-foreground">{name}</span>
          {email && <span className="truncate">{email}</span>}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={signOut}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** One button that flips between light and dark (as in the CRM): the icon shows the mode it switches to. */
function ThemeToggle() {
  const { resolved, setTheme } = useTheme();
  const dark = resolved === "dark";
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-pressed={dark}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
    >
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}

const SIDEBAR_KEY = "adminSidebar"; // "open" | "collapsed" (wide screens only)
const isWide = () => window.matchMedia?.("(min-width: 768px)").matches ?? true;

/**
 * Admin shell, as in the CRM: a frosted sidebar (256px, or a 48px icon rail when collapsed; a
 * slide-in panel on phones), a sticky 56px top bar, and the page on the warm colour field.
 * Ctrl/⌘ + B shows or hides the sidebar.
 */
const AdminLayout = () => {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(SIDEBAR_KEY) === "collapsed");
  const [pending, setPending] = useState(0);

  useEffect(() => {
    localStorage.setItem(SIDEBAR_KEY, collapsed ? "collapsed" : "open");
  }, [collapsed]);

  const toggleSidebar = useCallback(() => {
    if (isWide()) setCollapsed((c) => !c);
    else setMobileOpen((o) => !o);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() === "b" && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        toggleSidebar();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleSidebar]);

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
      <div className="flex min-h-screen">
        <aside
          className={cn(
            "sticky top-0 z-30 hidden h-screen shrink-0 transition-[width] duration-200 ease-linear md:block",
            collapsed ? "w-12" : "w-64"
          )}
        >
          <SidebarNav pending={pending} collapsed={collapsed} />
        </aside>

        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" aria-describedby={undefined} className="w-72 p-0 sm:max-w-72">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <SidebarNav pending={pending} />
          </SheetContent>
        </Sheet>

        {/* min-w-0: a wide table scrolls inside its card instead of widening the page. */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-glass-line bg-glass-bar px-6 backdrop-blur-xl">
            <Button
              variant="ghost"
              size="icon-sm"
              className="-ml-2 text-ink-faint hover:text-ink"
              onClick={toggleSidebar}
              aria-label="Toggle sidebar"
              title="Toggle sidebar (Ctrl+B)"
            >
              <PanelLeft />
            </Button>
            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <UserMenu name={session.name()} email={session.email()} />
            </div>
          </header>

          <main className="flex-1 px-6 pb-10 pt-5">
            <Outlet />
          </main>
        </div>
      </div>
    </ShellContext.Provider>
  );
};

export default AdminLayout;
