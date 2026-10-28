"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Laptop, Moon, Sun } from "lucide-react";
import { FOCUS } from "@/components/admin/styles";
import { cn } from "@/lib/utils";

const THEMES = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Laptop },
] as const;

/** Light, dark or follow the device. The same setting as the account menu in the app, so a choice made in one place holds in the other. */
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  // false on the server, true in the browser: avoids a hydration mismatch on the pressed state.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  return (
    <div role="group" aria-label="Colour theme" className="flex rounded-full border border-[var(--a-line)] bg-[var(--a-surface)] p-0.5">
      {THEMES.map(({ value, label, icon: Icon }) => {
        const isOn = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            aria-pressed={isOn}
            aria-label={label}
            title={label}
            onClick={() => setTheme(value)}
            className={cn(
              "grid size-11 place-items-center rounded-full",
              FOCUS,
              isOn ? "bg-[var(--a-teal-wash)] text-[var(--a-teal-ink)]" : "text-[var(--a-ink-2)] hover:bg-[var(--a-subtle)]",
            )}
          >
            <Icon size={18} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
