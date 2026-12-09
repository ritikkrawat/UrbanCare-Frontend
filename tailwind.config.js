/**
 * Tailwind is used by the admin panel only (shadcn/ui components).
 *
 * - `content` lists admin files only, so no utility classes are generated for the
 *   citizen side.
 * - `important: ".admin-ui"` prefixes every utility with `.admin-ui`, a class the admin
 *   routes put on <body> while they are open. Utilities therefore never match anything
 *   on the citizen side, even if a class name happens to be the same.
 * - Tailwind's global reset (preflight) is off; a copy scoped to `.admin-ui` lives in
 *   src/admin/styles/admin.css.
 */
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/admin/**/*.{js,jsx}", "./src/routes/adminRoutes.jsx"],
  important: ".admin-ui",
  darkMode: ["class"],
  corePlugins: { preflight: false },
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Inter Variable"', "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Consolas", "monospace"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar))",
          foreground: "hsl(var(--sidebar-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          muted: "hsl(var(--sidebar-muted))",
        },
        chart: {
          1: "hsl(var(--chart-1))",
          2: "hsl(var(--chart-2))",
          3: "hsl(var(--chart-3))",
          4: "hsl(var(--chart-4))",
          5: "hsl(var(--chart-5))",
        },
        status: {
          pending: "hsl(var(--status-pending))",
          progress: "hsl(var(--status-progress))",
          resolved: "hsl(var(--status-resolved))",
          closed: "hsl(var(--status-closed))",
        },
        row: {
          hover: "hsl(var(--row-hover))",
          selected: "hsl(var(--row-selected))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
