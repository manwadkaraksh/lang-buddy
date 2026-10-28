// Class strings shared by the admin components. Colours come from the --a-* variables of the admin theme (app/globals.css).

export const FOCUS = "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--a-surface)]";

export const CARD = "rounded-[24px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)] md:p-6";

/** A small uppercase label over a card's heading. Joined as a plain string: twMerge would drop the custom size when a colour follows. */
export const EYEBROW = "text-label uppercase text-[var(--a-ink-2)]";

export const HEADING = "text-title leading-snug";

export const MUTED = "text-[var(--a-ink-2)]";

export const TH = "px-4 py-3 text-left text-label uppercase font-bold text-[var(--a-ink-2)] whitespace-nowrap";
export const TD = "px-4 py-3.5 align-middle";

export type Tone = "good" | "warn" | "bad" | "none";

export const TONE_TEXT: Record<Tone, string> = {
  good: "text-[var(--a-good-ink)]",
  warn: "text-[var(--a-warn-ink)]",
  bad: "text-[var(--a-bad-ink)]",
  none: "text-[var(--a-ink-2)]",
};

export const TONE_PILL: Record<Tone, string> = {
  good: "bg-[var(--a-good-wash)] text-[var(--a-good-ink)]",
  warn: "bg-[var(--a-warn-wash)] text-[var(--a-warn-ink)]",
  bad: "bg-[var(--a-bad-wash)] text-[var(--a-bad-ink)]",
  none: "bg-[var(--a-subtle)] text-[var(--a-ink-2)]",
};

export const TONE_FILL: Record<Tone, string> = {
  good: "bg-[var(--a-good)]",
  warn: "bg-[var(--a-warn)]",
  bad: "bg-[var(--a-bad)]",
  none: "bg-[var(--a-line)]",
};

export const CHIP =
  "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors duration-200 motion-reduce:transition-none";
export const CHIP_IDLE = "border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-ink)] hover:bg-[var(--a-subtle)]";
// The selected border is the app's own brand border (as in its filter chips), not an admin colour.
export const CHIP_ACTIVE = "border-brand bg-[var(--a-surface)] text-[var(--a-ink)]";

export const BUTTON_PRIMARY =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[var(--a-teal)] px-5 text-sm font-bold text-[var(--a-on-teal)] hover:brightness-110";
export const BUTTON_OUTLINE =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[var(--a-line)] bg-[var(--a-surface)] px-4 text-sm font-semibold text-[var(--a-ink)] hover:bg-[var(--a-subtle)] disabled:opacity-50";
export const LINK = "font-semibold text-[var(--a-teal-ink)] underline underline-offset-4";

export const FIELD =
  "min-h-11 rounded-full border border-[var(--a-line)] bg-[var(--a-surface)] px-4 text-sm text-[var(--a-ink)] placeholder:text-[var(--a-ink-2)] focus-visible:outline-none focus-visible:border-ring";
