import { BookOpen, PenLine } from "lucide-react";
import { cn } from "@/lib/utils";

/** The pill that says whose a note is: Curated (by Lang Buddy, read-only) or Personal (the learner's own). */
export function NoteTypeTag({
  isSystem,
  label,
  className,
}: {
  isSystem: boolean;
  /** Overrides the default text, for example "Curated by Lang Buddy". */
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold",
        isSystem ? "bg-brand-wash text-brand-ink" : "bg-sticky-tag-bg text-sticky-tag-text",
        className,
      )}
    >
      {isSystem ? <BookOpen aria-hidden className="size-3.5" /> : <PenLine aria-hidden className="size-3.5" />}
      {label ?? (isSystem ? "Curated" : "Personal")}
    </span>
  );
}
