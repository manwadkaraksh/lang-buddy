import { cn } from "@/lib/utils";

/** The small "Beta" label for features that are still being tuned, so nobody takes their answers as final. */
export function BetaTag({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center rounded-full border border-line bg-secondary px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-ink-2", className)}>
      Beta<span className="sr-only"> feature</span>
    </span>
  );
}

/** What the speaking feature says about itself wherever it shows a score. */
export const SPEAKING_BETA_NOTE = "The score is a guide and can be wrong, especially on short words like am or ich.";
