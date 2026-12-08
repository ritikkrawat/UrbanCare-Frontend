import "../admin/lib/resize-observer"; // must run before any Radix/cmdk/Recharts component mounts
import { Navigate, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import "@fontsource-variable/inter";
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
        <Toaster theme={theme.resolved} position="bottom-right" closeButton richColors toastOptions={{ className: "font-sans" }} />
      </TooltipProvider>
    </ThemeContext.Provider>
  );
};

export default AdminRoutes;
