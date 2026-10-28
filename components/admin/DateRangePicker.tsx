"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Calendar, ChevronDown } from "lucide-react";
import { BUTTON_PRIMARY, FIELD, FOCUS } from "@/components/admin/styles";
import { cn } from "@/lib/utils";

export type Preset = { key: string; label: string; caption: string };

/**
 * The date range of an admin page: a button showing the current range and, when opened, the presets and a custom range. Every choice is
 * a link or a plain GET form, so the range lives in the URL and the page stays server-rendered. Escape and a click outside close it, and
 * focus goes back to the button.
 */
export function DateRangePicker({
  label,
  caption,
  currentKey,
  from,
  to,
  presets,
  basePath,
  keep = {},
  minDay,
  maxDay,
}: {
  label: string;
  caption: string;
  currentKey: string;
  from: string;
  to: string;
  presets: Preset[];
  /** The page the links go to. */
  basePath: string;
  /** Other query values to carry over (filters, sort). */
  keep?: Record<string, string>;
  minDay: string;
  maxDay: string;
}) {
  const [isOpen, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onPointer = (event: PointerEvent) => {
      if (!panel.current?.contains(event.target as Node) && !button.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [isOpen]);

  const href = (key: string) => `${basePath}?${new URLSearchParams({ ...keep, range: key })}`;

  return (
    <div className="relative">
      <button
        ref={button}
        type="button"
        aria-expanded={isOpen}
        aria-controls={id}
        onClick={() => setOpen(!isOpen)}
        className={cn(
          "flex min-h-11 items-center gap-2 rounded-full border border-[var(--a-line)] bg-[var(--a-surface)] px-4 text-sm shadow-[var(--a-shadow)]",
          FOCUS,
        )}
      >
        <Calendar size={16} aria-hidden className="text-[var(--a-ink-2)]" />
        <span className="font-bold">{label}</span>
        <span className="text-[var(--a-ink-2)] max-sm:sr-only">{caption}</span>
        <ChevronDown size={16} aria-hidden className={cn("text-[var(--a-ink-2)] transition-transform motion-reduce:transition-none", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <div
          ref={panel}
          id={id}
          role="group"
          aria-label="Choose a date range"
          className="absolute right-0 z-30 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-[20px] border border-[var(--a-line)] bg-[var(--a-surface)] p-3 shadow-[0_12px_40px_rgb(0_0_0/0.18)]"
        >
          <ul>
            {presets.map((preset) => (
              <li key={preset.key}>
                <Link
                  href={href(preset.key)}
                  aria-current={currentKey === preset.key ? "true" : undefined}
                  className={cn(
                    "flex min-h-11 items-center justify-between gap-4 rounded-xl px-3 text-sm",
                    FOCUS,
                    currentKey === preset.key ? "bg-[var(--a-subtle)] font-bold" : "font-medium hover:bg-[var(--a-subtle)]",
                  )}
                >
                  {preset.label}
                  <span className="text-xs font-normal text-[var(--a-ink-2)]">{preset.caption}</span>
                </Link>
              </li>
            ))}
          </ul>
          <form action={basePath} className="mt-2 space-y-3 border-t border-[var(--a-line)] px-1 pt-3">
            <p className="text-label uppercase text-[var(--a-ink-2)]">Custom range</p>
            {Object.entries(keep).map(([name, value]) => (
              <input key={name} type="hidden" name={name} value={value} />
            ))}
            <input type="hidden" name="range" value="custom" />
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1 text-xs text-[var(--a-ink-2)]">
                From
                <input type="date" name="from" defaultValue={from} min={minDay} max={maxDay} required className={cn(FIELD, "w-full rounded-xl")} />
              </label>
              <label className="space-y-1 text-xs text-[var(--a-ink-2)]">
                To
                <input type="date" name="to" defaultValue={to} min={minDay} max={maxDay} required className={cn(FIELD, "w-full rounded-xl")} />
              </label>
            </div>
            <button type="submit" className={cn(BUTTON_PRIMARY, "w-full", FOCUS)}>
              Apply range
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
