import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

export default {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}", // shared class lists such as lib/markdown-styles.ts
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
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        surface: "hsl(var(--surface))",
        ink: { DEFAULT: "hsl(var(--ink))", 2: "hsl(var(--ink-2))" },
        line: "hsl(var(--line))",
        brand: {
          DEFAULT: "hsl(var(--brand))",
          foreground: "hsl(var(--brand-foreground))",
          ink: "hsl(var(--brand-ink))",
          wash: "hsl(var(--brand-wash))",
        },
        der: { DEFAULT: "hsl(var(--der))", wash: "hsl(var(--der-wash))" },
        die: { DEFAULT: "hsl(var(--die))", wash: "hsl(var(--die-wash))" },
        wrong: { DEFAULT: "hsl(var(--wrong))", wash: "hsl(var(--wrong-wash))" },
        das: { DEFAULT: "hsl(var(--das))", wash: "hsl(var(--das-wash))" },
        sky: {
          dawn: "hsl(var(--sky-dawn))",
          day: "hsl(var(--sky-day))",
          dusk: "hsl(var(--sky-dusk))",
          night: "hsl(var(--sky-night))",
          sun: "hsl(var(--sky-sun))",
          moon: "hsl(var(--sky-moon))",
        },
        map: { land: "hsl(var(--map-land))", "land-2": "hsl(var(--map-land-2))", line: "hsl(var(--map-line))" },
        pin: { 1: "hsl(var(--pin-1))", 2: "hsl(var(--pin-2))", 3: "hsl(var(--pin-3))", 4: "hsl(var(--pin-4))" },
        sticky: {
          bg: "hsl(var(--sticky-bg))",
          border: "hsl(var(--sticky-border))",
          "tag-bg": "hsl(var(--sticky-tag-bg))",
          "tag-text": "hsl(var(--sticky-tag-text))",
        },
      },
      // Root is 16px. Headings are heavy and tightly spaced; labels are small bold capitals in the same typeface.
      fontSize: {
        "title-lg": ["2rem", { lineHeight: "1.1", fontWeight: "800", letterSpacing: "-0.04em" }],
        title: ["1.3rem", { lineHeight: "1.25", fontWeight: "800", letterSpacing: "-0.025em" }],
        german: ["1.15rem", { lineHeight: "1.5", fontWeight: "600" }],
        label: ["0.7rem", { lineHeight: "1.4", letterSpacing: "0.1em", fontWeight: "700" }],
      },
      // One family for English and German; `font-german` stays as a name for "German text" but is the same face.
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        german: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        lg: "var(--radius)", /* cards 28 */
        md: "1rem", /* inputs, menus, inner boxes 16 */
        sm: "0.75rem",
        sheet: "1.75rem",
      },
    },
  },
  plugins: [animate],
} satisfies Config;
