import { TONE_PILL, type Tone } from "@/components/admin/styles";
import { cn } from "@/lib/utils";

/** A small rounded label. The words always say the same as the colour, so the colour is never the only signal. */
export function StatusPill({ tone, children, dot = false, className }: { tone: Tone; children: React.ReactNode; dot?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex min-h-6 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold", TONE_PILL[tone], className)}>
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
