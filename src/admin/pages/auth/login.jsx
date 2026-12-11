import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Building2, Eye, EyeOff, LoaderCircle } from "lucide-react";
import { api, session } from "../../lib/api";
import { Button } from "../../components/ui/button";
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

  // The CRM's sign-in page: one card centred on the warm page, the mark and name on top, then the
  // title. Fields and the button are 40px, a size up from the app's dense 32px.
  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-10">
      <section className="w-full max-w-[400px] rounded-[20px] border border-border/70 bg-white/90 p-8 shadow-[0_1px_2px_rgba(60,45,35,0.05),0_28px_56px_-28px_rgba(60,45,35,0.32)] backdrop-blur-xl sm:p-9 dark:border-glass-line dark:bg-glass-strong dark:shadow-[0_28px_56px_-28px_rgba(0,0,0,0.8)]">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] bg-brand-strong text-white">
            <Building2 className="size-[18px]" strokeWidth={2.1} />
          </span>
          <span className="text-[17px] font-bold tracking-tight">UrbanCare</span>
        </div>
        <header className="mb-6 mt-7">
          <h1 className="text-[21px] font-semibold leading-tight tracking-tight">Admin sign in</h1>
          <p className="mt-1.5 text-ink-muted">Enter the admin email and password for this portal.</p>
        </header>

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
              className="h-10"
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
                className="h-10 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPass((v) => !v)}
                aria-label={showPass ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {showPass ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>

          <Button type="submit" className="mt-1 h-10 w-full font-semibold" disabled={loading}>
            {loading && <LoaderCircle className="animate-spin" />}
            {loading ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <p className="mt-6 text-center text-ink-muted">
          Not an admin?{" "}
          <Link to="/" className="font-medium text-link underline-offset-4 hover:underline">
            Go to the citizen portal
          </Link>
        </p>
      </section>
    </main>
  );
};

export default AdminLogin;
