import { TONE_FILL, type Tone } from "@/components/admin/styles";
import { cn } from "@/lib/utils";

/** A thin bar for a percentage. It is decorative: the number is always written next to it. */
export function Meter({ percent, tone = "good", className }: { percent: number; tone?: Tone | "teal"; className?: string }) {
  return (
    <div aria-hidden className={cn("h-2 overflow-hidden rounded-full bg-[var(--a-subtle)] ring-1 ring-inset ring-[var(--a-line)]", className)}>
      <div
        className={cn("h-full rounded-full", tone === "teal" ? "bg-[var(--a-chart)]" : TONE_FILL[tone])}
        style={{ width: `${Math.max(0, Math.min(100, percent))}%` }}
      />
    </div>
  );
}
