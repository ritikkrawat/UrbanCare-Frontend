import { useNavigate } from "react-router-dom";
import { Check, Info, LogOut, Monitor, Moon, Settings as SettingsIcon, Sun } from "lucide-react";
import { session } from "../../lib/api";
import { useTheme } from "../../lib/theme";
import { cn } from "../../lib/utils";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Alert, Avatar } from "../../components/ui/misc";
import { PageHeader } from "../../components/shared";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Small picture of the admin panel in a given theme. */
function ThemePreview({ mode }) {
  const dark = mode === "dark";
  const half = mode === "system";
  const pane = (isDark) => (
    <div className={cn("flex h-full flex-1", isDark ? "bg-slate-950" : "bg-slate-50")}>
      <div className="w-1/4 bg-slate-900" />
      <div className="grid flex-1 content-start gap-1.5 p-2">
        <div className={cn("h-1.5 w-1/2 rounded-full", isDark ? "bg-slate-600" : "bg-slate-300")} />
        <div className="grid grid-cols-2 gap-1.5">
          <div className={cn("h-5 rounded", isDark ? "bg-slate-800" : "bg-white shadow-sm")} />
          <div className={cn("h-5 rounded", isDark ? "bg-slate-800" : "bg-white shadow-sm")} />
        </div>
        <div className="h-1.5 w-2/3 rounded-full bg-blue-500" />
      </div>
    </div>
  );
  return <div className="flex h-20 overflow-hidden rounded-md border">{half ? <>{pane(false)}{pane(true)}</> : pane(dark)}</div>;
}

const Settings = () => {
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const name = session.name();
  const email = session.email();

  const signOut = () => {
    session.clear();
    navigate("/admin/login", { replace: true });
  };

  return (
    <div className="grid max-w-3xl gap-6">
      <PageHeader icon={SettingsIcon} title="Settings" description="Your admin account and how the admin panel looks." />

      <Card>
        <CardHeader>
          <CardTitle>Account</CardTitle>
          <CardDescription>The admin account you are signed in with.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-5">
          <div className="flex items-center gap-4">
            <Avatar name={name} className="size-14 text-lg" />
            <div className="grid gap-0.5">
              <span className="font-semibold">{name}</span>
              <span className="text-sm text-muted-foreground">{email || "Email not available — sign in again to show it."}</span>
              <span className="mt-1 inline-flex w-fit items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                Administrator
              </span>
            </div>
          </div>
          <Alert icon={Info} title="Changing the admin email or password">
            They are set on the server (ADMIN_EMAIL and ADMIN_PASSWORD in the backend's .env file), so they can't be
            changed here. Update them there and restart the backend.
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose a theme. System follows your device's light or dark setting.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Theme">
            {THEMES.map(({ value, label, icon: Icon }) => {
              const selected = theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTheme(value)}
                  className={cn(
                    "group grid gap-3 rounded-lg border-2 p-3 text-left transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    selected ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                  )}
                >
                  <ThemePreview mode={value} />
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <Icon className={cn("size-4", selected ? "text-primary" : "text-muted-foreground")} />
                    {label}
                    {selected && (
                      <span className="ml-auto flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Check className="size-3" />
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Session</CardTitle>
          <CardDescription>
            You stay signed in until you close this browser tab, for up to 7 days.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="outline" onClick={signOut} className="text-destructive hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive">
            <LogOut />
            Sign out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default Settings;
