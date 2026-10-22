/** The 1px focus ring used on every lesson button (the same classes as Button). */
export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
export const LABEL = "text-label uppercase text-ink-2";

/** Quiz option and answer states, the same as the Practice quiz: right = green border and check, wrong = red border and X. */
export const OPTION_IDLE = "border-line bg-surface hover:bg-secondary/50";
export const OPTION_LOCKED = "cursor-default border-line bg-surface text-ink-2";
export const OPTION_RIGHT = "border-brand bg-brand-wash text-brand-ink shadow-[inset_0_0_0_1px_hsl(var(--brand))]";
export const OPTION_WRONG = "border-wrong bg-wrong-wash text-ink shadow-[inset_0_0_0_1px_hsl(var(--wrong))]";
