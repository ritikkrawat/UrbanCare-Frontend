import { createContext, useContext, useEffect, useLayoutEffect, useState } from "react";

const STORAGE_KEY = "adminTheme"; // "light" | "dark" | "system"

export const ThemeContext = createContext({ theme: "system", resolved: "light", setTheme: () => {} });
export const useTheme = () => useContext(ThemeContext);

const systemPrefersDark = () => window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;

/**
 * Theme state for the admin panel. While the admin routes are open, <body> carries
 * `admin-ui` (which scopes all admin styles) and `dark` when the dark theme is on.
 * Both classes are removed again when leaving the admin panel.
 */
export function useAdminTheme() {
  const [theme, setThemeState] = useState(() => localStorage.getItem(STORAGE_KEY) || "system");
  const [systemDark, setSystemDark] = useState(systemPrefersDark);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return undefined;
    const onChange = (e) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolved = theme === "system" ? (systemDark ? "dark" : "light") : theme;

  useLayoutEffect(() => {
    document.body.classList.add("admin-ui");
    // Smaller base size for the admin panel (see `.admin-root` in admin.css).
    document.documentElement.classList.add("admin-root");
    return () => {
      document.body.classList.remove("admin-ui", "dark");
      document.documentElement.classList.remove("admin-root");
    };
  }, []);

  useLayoutEffect(() => {
    document.body.classList.toggle("dark", resolved === "dark");
  }, [resolved]);

  const setTheme = (next) => {
    localStorage.setItem(STORAGE_KEY, next);
    setThemeState(next);
  };

  return { theme, resolved, setTheme };
}
