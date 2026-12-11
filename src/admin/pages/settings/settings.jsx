import { Check, Info, Moon, Palette, Settings as SettingsIcon, Sun, Timer, UserRound } from "lucide-react";
import { session } from "../../lib/api";
import { useTheme } from "../../lib/theme";
import { cn } from "../../lib/utils";
import { Card, CardContent, CardHead } from "../../components/ui/card";
import { Alert, Avatar, Badge } from "../../components/ui/misc";
import { PageHeader } from "../../components/shared";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/** Small picture of the admin panel in a given theme: sidebar with the orange pill, two glass cards. */
function ThemePreview({ mode }) {
  const dark = mode === "dark";
  return (
    <div className={cn("flex h-20 overflow-hidden rounded-lg border", dark ? "border-[#35302c] bg-[#121013]" : "border-border bg-[#e6e2dc]")}>
      <div className={cn("grid w-1/4 content-start gap-1 p-1.5", dark ? "bg-[#1a181c]" : "bg-[#eae7e2]")}>
        <div className="h-2 rounded-sm bg-brand-strong" />
        <div className={cn("h-1.5 rounded-full", dark ? "bg-[#35302c]" : "bg-[#dcd8d2]")} />
        <div className={cn("h-1.5 rounded-full", dark ? "bg-[#35302c]" : "bg-[#dcd8d2]")} />
      </div>
      <div className="grid flex-1 content-start gap-1.5 p-2">
        <div className={cn("h-1.5 w-1/2 rounded-full", dark ? "bg-[#a8a29e]" : "bg-[#6b645f]")} />
        <div className="grid grid-cols-2 gap-1.5">
          <div className={cn("h-6 rounded-md", dark ? "bg-[#221f23]" : "bg-[#f4f1ed]")} />
          <div className={cn("h-6 rounded-md", dark ? "bg-[#221f23]" : "bg-[#f4f1ed]")} />
        </div>
        <div className="h-1.5 w-1/3 rounded-full bg-brand" />
      </div>
    </div>
  );
}

const Settings = () => {
  const { resolved, setTheme } = useTheme();
  const name = session.name();
  const email = session.email();

  return (
    <div className="grid max-w-3xl gap-4">
      <PageHeader icon={SettingsIcon} title="Settings" description="Your admin account and how the admin panel looks." />

      <Card>
        <CardHead icon={UserRound} title="Account" note="The admin account you are signed in with." />
        <CardContent className="grid gap-5">
          <div className="flex items-center gap-4">
            <Avatar name={name} className="size-11 text-sm" />
            <div className="grid gap-0.5">
              <span className="text-[13.5px] font-semibold">{name}</span>
              <span className="text-body text-muted-foreground">{email || "Email not available — sign in again to show it."}</span>
              <Badge variant="brand" className="mt-1">Administrator</Badge>
            </div>
          </div>
          <Alert icon={Info} title="Changing the admin email or password">
            They are set on the server (ADMIN_EMAIL and ADMIN_PASSWORD in the backend's .env file), so they can't be
            changed here. Update them there and restart the backend.
          </Alert>
        </CardContent>
      </Card>

      <Card>
        <CardHead icon={Palette} title="Appearance" note="Light or dark. The sun / moon button in the top bar switches it too." />
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Theme">
            {THEMES.map(({ value, label, icon: Icon }) => {
              const selected = resolved === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setTheme(value)}
                  className={cn(
                    "glass-field group grid gap-3 rounded-xl border p-3 text-left outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-brand/60",
                    selected ? "ring-2 ring-brand/60" : "hover:bg-glass-strong"
                  )}
                >
                  <ThemePreview mode={value} />
                  <span className="flex items-center gap-2 text-[13px] font-semibold">
                    <Icon className={cn("size-4", selected ? "text-link" : "text-muted-foreground")} />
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
        <CardHead
          icon={Timer}
          title="Session"
          note="You stay signed in until you close this browser tab, for up to 7 days. Sign out from your name at the top right."
        />
      </Card>
    </div>
  );
};

export default Settings;
