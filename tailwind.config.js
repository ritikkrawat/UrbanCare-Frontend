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
          solid: "hsl(var(--destructive-solid))",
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
        // The CRM's own names (see the theme in src/admin/styles/admin.css).
        ink: {
          DEFAULT: "hsl(var(--ink))",
          muted: "hsl(var(--ink-muted))",
          faint: "hsl(var(--ink-faint))",
        },
        brand: {
          DEFAULT: "hsl(var(--brand))",
          strong: "hsl(var(--brand-strong))",
          wash: "hsl(var(--brand-wash))",
        },
        link: "hsl(var(--link))",
        surface: "hsl(var(--surface))",
        "border-soft": "hsl(var(--border-soft))",
        chrome: "hsl(var(--chrome-active))",
        glass: {
          DEFAULT: "var(--glass)",
          strong: "var(--glass-strong)",
          side: "var(--glass-side)",
          bar: "var(--glass-bar)",
          field: "var(--glass-field)",
          line: "var(--glass-line)",
          rule: "var(--glass-rule)",
          hover: "var(--glass-hover)",
        },
        pill: {
          pending: "var(--pill-pending)",
          "pending-fg": "var(--pill-pending-fg)",
          progress: "var(--pill-progress)",
          "progress-fg": "var(--pill-progress-fg)",
          resolved: "var(--pill-resolved)",
          "resolved-fg": "var(--pill-resolved-fg)",
          closed: "var(--pill-closed)",
          "closed-fg": "var(--pill-closed-fg)",
          high: "var(--pill-high)",
          "high-fg": "var(--pill-high-fg)",
          medium: "var(--pill-medium)",
          "medium-fg": "var(--pill-medium-fg)",
          low: "var(--pill-low)",
          "low-fg": "var(--pill-low-fg)",
          none: "var(--pill-none)",
          "none-fg": "var(--pill-none-fg)",
        },
        alert: {
          red: "var(--alert-red)",
          yellow: "var(--alert-yellow)",
          purple: "var(--alert-purple)",
          gold: "var(--alert-gold)",
        },
        // The soft circle behind a card's icon. Not "chip": text-chip is the 12px size, and a colour
        // of the same name would also paint that text grey.
        circle: {
          DEFAULT: "var(--chip-bg)",
          foreground: "var(--chip-fg)",
        },
        select: {
          DEFAULT: "var(--select)",
          foreground: "var(--select-ink)",
        },
        sidebar: {
          DEFAULT: "var(--sidebar)",
          foreground: "var(--sidebar-foreground)",
          accent: "var(--sidebar-accent)",
          "accent-foreground": "var(--sidebar-accent-foreground)",
          border: "var(--sidebar-border)",
          muted: "var(--sidebar-muted)",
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
          head: "hsl(var(--row-head))",
          hover: "hsl(var(--row-hover))",
          selected: "hsl(var(--row-selected))",
        },
      },
      // The CRM's radius ladder, tiered by size: chip 4px (sm), control 6px (md), panel 8px (lg),
      // 12px (xl); glass cards and table panels 18px.
      borderRadius: {
        sm: "4px",
        md: "6px",
        lg: "8px",
        xl: "12px",
        glass: "18px",
      },
      // The CRM's type scale: label 11px, chip 12px, body / table row 13px.
      fontSize: {
        label: ["11px", { lineHeight: "1.2" }],
        chip: ["12px", { lineHeight: "1.2" }],
        body: ["13px", { lineHeight: "1.45" }],
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
