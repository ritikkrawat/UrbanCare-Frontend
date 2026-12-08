import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import UserRoutes from "./routes/userRoutes.jsx";
import StatusPage from "./user/pages/StatusPage/statusPage.jsx";

// The admin panel (and its chart and UI libraries) loads only when an /admin page is opened.
const AdminRoutes = lazy(() => import("./routes/adminRoutes.jsx"));

const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/status" element={<StatusPage />} />
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={null}>
              <AdminRoutes />
            </Suspense>
          }
        />
        <Route path="/*" element={<UserRoutes />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
