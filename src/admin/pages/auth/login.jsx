import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, ChartColumn, Eye, EyeOff, Images, LoaderCircle, ShieldCheck } from "lucide-react";
import { api, session } from "../../lib/api";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../../components/ui/card";
import { Field, Input } from "../../components/ui/form-controls";
import { Alert } from "../../components/ui/misc";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AdminLogin = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [touched, setTouched] = useState({});
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fieldError = (field) => {
    if (!touched[field]) return "";
    if (!form[field].trim()) return field === "email" ? "Enter your email." : "Enter your password.";
    if (field === "email" && !EMAIL_RE.test(form.email.trim())) return "Enter a valid email address.";
    return "";
  };

  const update = (field) => (e) => setForm((p) => ({ ...p, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!EMAIL_RE.test(form.email.trim()) || !form.password.trim()) return;

    setLoading(true);
    setError("");
    try {
      const data = await api("/login", { method: "POST", body: { email: form.email.trim(), password: form.password } });
      session.save(data);
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <div className="relative hidden overflow-hidden bg-sidebar p-10 text-sidebar-foreground lg:flex lg:flex-col">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.06] [background-image:linear-gradient(to_right,white_1px,transparent_1px),linear-gradient(to_bottom,white_1px,transparent_1px)] [background-size:44px_44px]"
        />
        <div aria-hidden="true" className="absolute -right-32 -top-32 size-[28rem] rounded-full bg-primary/25 blur-3xl" />
        <div className="relative flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-lg shadow-primary/40">
            <Building2 className="size-5" />
          </div>
          <span className="text-lg font-semibold text-white">UrbanCare</span>
        </div>
        <div className="relative mt-auto max-w-md">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Every complaint, from report to resolution.
          </h1>
          <p className="mt-3 text-base text-sidebar-foreground">
            Review what citizens report, assign field officers and keep every case moving.
          </p>
          <ul className="mt-8 grid gap-3 text-sm">
            {[
              [Images, "See the photos and videos citizens attach"],
              [ShieldCheck, "Assign complaints to officers by department"],
              [ChartColumn, "Follow trends and resolution times"],
            ].map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-3">
                <span className="flex size-8 items-center justify-center rounded-lg bg-white/10 text-white">
                  <Icon className="size-4" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex items-center justify-center gap-2.5 lg:hidden">
          <div className="flex size-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Building2 className="size-4" />
          </div>
          <span className="text-lg font-semibold tracking-tight">UrbanCare</span>
        </div>

        <Card className="shadow-lg shadow-slate-900/5">
          <CardHeader className="text-center">
            <CardTitle className="text-xl">Admin sign in</CardTitle>
            <CardDescription>Enter the admin email and password for this portal.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} noValidate className="grid gap-4">
              {error && <Alert variant="destructive">{error}</Alert>}

              <Field label="Email" htmlFor="admin-email" error={fieldError("email")}>
                <Input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  placeholder="admin@example.com"
                  value={form.email}
                  onChange={update("email")}
                  onBlur={() => setTouched((p) => ({ ...p, email: true }))}
                  aria-invalid={!!fieldError("email")}
                  autoFocus
                />
              </Field>

              <Field label="Password" htmlFor="admin-password" error={fieldError("password")}>
                <div className="relative">
                  <Input
                    id="admin-password"
                    type={showPass ? "text" : "password"}
                    autoComplete="current-password"
                    value={form.password}
                    onChange={update("password")}
                    onBlur={() => setTouched((p) => ({ ...p, password: true }))}
                    aria-invalid={!!fieldError("password")}
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Field>

              <Button type="submit" className="mt-1 w-full" disabled={loading}>
                {loading && <LoaderCircle className="animate-spin" />}
                {loading ? "Signing in…" : "Sign in"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Not an admin?{" "}
          <Link to="/" className="underline underline-offset-4 hover:text-foreground">
            Go to the citizen portal
          </Link>
        </p>
      </div>
      </div>
    </div>
  );
};

export default AdminLogin;
