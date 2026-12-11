import "../admin/lib/resize-observer"; // must run before any Radix/cmdk/Recharts component mounts
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { CircleCheck, Info, LoaderCircle, OctagonX, TriangleAlert } from "lucide-react";
import "@fontsource-variable/inter/opsz.css"; // Inter, weights 100–900 + optical size (as in the CRM)
import "../admin/styles/admin.css";

import { ThemeContext, useAdminTheme } from "../admin/lib/theme";
import { TooltipProvider } from "../admin/components/ui/menu";
import AdminLayout from "../admin/layouts/layout.jsx";
import AdminLogin from "../admin/pages/auth/login";
import AdminDashboard from "../admin/pages/dashboard/dashboard";
import Complaints from "../admin/pages/complaints/complaints";
import Users from "../admin/pages/users/user";
import Analytics from "../admin/pages/analytics/analytics";
import Officers from "../admin/pages/officers/officers";
import Settings from "../admin/pages/settings/settings";

import PublicRoute from "./publicRoutes";
import AdminProtectedRoute from "./adminProtectedRoute";

// Notices as in the CRM: top right, just under the 56px top bar, frosted, with an orange edge (red when
// something failed); they go by themselves.
const TOAST =
  "flex w-[356px] max-w-[calc(100vw-32px)] items-start gap-3 rounded-2xl border px-4 py-3.5 font-sans text-ink " +
  "bg-white/10 dark:bg-black/15 [backdrop-filter:blur(10px)_saturate(1.2)] [-webkit-backdrop-filter:blur(10px)_saturate(1.2)]";
const TOAST_ORANGE =
  "border-[color:color-mix(in_srgb,hsl(var(--brand))_60%,transparent)] " +
  "shadow-[0_0_0_3px_color-mix(in_srgb,hsl(var(--brand))_10%,transparent),0_18px_40px_-14px_color-mix(in_srgb,hsl(var(--brand))_45%,transparent)]";
const TOAST_FAILED =
  "border-[color:color-mix(in_srgb,var(--alert-red)_60%,transparent)] " +
  "shadow-[0_0_0_3px_color-mix(in_srgb,var(--alert-red)_10%,transparent),0_18px_40px_-14px_color-mix(in_srgb,var(--alert-red)_45%,transparent)]";

const toastIcons = {
  success: <CircleCheck className="size-[18px] text-pill-resolved-fg" />,
  info: <Info className="size-[18px] text-link" />,
  warning: <TriangleAlert className="size-[18px] text-alert-gold" />,
  error: <OctagonX className="size-[18px] text-alert-red" />,
  loading: <LoaderCircle className="size-[18px] animate-spin text-ink-muted" />,
};

const toastOptions = {
  unstyled: true,
  classNames: {
    toast: TOAST,
    success: TOAST_ORANGE,
    info: TOAST_ORANGE,
    warning: TOAST_ORANGE,
    loading: TOAST_ORANGE,
    default: TOAST_ORANGE,
    error: TOAST_FAILED,
    icon: "mt-px flex shrink-0",
    content: "flex min-w-0 flex-col gap-0.5",
    title: "text-[13.5px] font-semibold leading-snug text-ink",
    description: "text-chip leading-snug text-ink-muted",
  },
};

const AdminRoutes = () => {
  const theme = useAdminTheme();

  return (
    <ThemeContext.Provider value={theme}>
      <TooltipProvider delayDuration={300}>
        <Routes>
          <Route path="login" element={<PublicRoute><AdminLogin /></PublicRoute>} />

          <Route element={<AdminProtectedRoute><AdminLayout /></AdminProtectedRoute>}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="complaints" element={<Complaints />} />
            <Route path="users" element={<Users />} />
            <Route path="officers" element={<Officers />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Routes>
        <Toaster theme={theme.resolved} position="top-right" offset={{ top: 64, right: 24 }} icons={toastIcons} toastOptions={toastOptions} />
      </TooltipProvider>
    </ThemeContext.Provider>
  );
};

export default AdminRoutes;
