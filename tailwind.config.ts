import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        surface: "hsl(var(--surface))",
        ink: { DEFAULT: "hsl(var(--ink))", 2: "hsl(var(--ink-2))" },
        line: "hsl(var(--line))",
        senf: { DEFAULT: "hsl(var(--senf))", ink: "hsl(var(--senf-ink))", wash: "hsl(var(--senf-wash))" },
        der: { DEFAULT: "hsl(var(--der))", wash: "hsl(var(--der-wash))" },
        die: { DEFAULT: "hsl(var(--die))", wash: "hsl(var(--die-wash))" },
        das: { DEFAULT: "hsl(var(--das))", wash: "hsl(var(--das-wash))" },
      },
      // Root is 17px, so these rem values give the PRD 9.1 scale: 34 / 22 / 20 / 17 / 15 / 12.
      fontSize: {
        "title-lg": ["2rem", { lineHeight: "1.2", fontWeight: "600" }],
        title: ["1.3rem", { lineHeight: "1.3", fontWeight: "650" }],
        german: ["1.15rem", { lineHeight: "1.5", fontWeight: "400" }],
        label: ["0.7rem", { lineHeight: "1.4", letterSpacing: "0.08em", fontWeight: "600" }],
      },
      fontFamily: {
        german: ["var(--font-literata)", "Georgia", "serif"],
      },
      borderRadius: {
        lg: "var(--radius)", /* cards 14 */
        md: "0.75rem", /* buttons 12 */
        sm: "calc(var(--radius) - 4px)",
        sheet: "1.375rem",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
