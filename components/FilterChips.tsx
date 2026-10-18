import { X } from "lucide-react";
import type { AppliedFilter } from "@/lib/words/list";

const chip =
  "relative inline-flex h-9 min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm font-semibold transition-colors md:px-3.5 " +
  // The pill is 36px tall; this stretches the tap area to 48px without changing how it looks.
  "after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-[''] " +
  "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

/**
 * The filters that are on, one removable chip each. Only `max` show; the rest collapse into a
 * "+N more" chip that opens the filters. The row never wraps, so long labels are cut with an ellipsis.
 */
export function FilterChips({
  filters,
  max,
  onRemove,
  onClear,
  onShowAll,
  count,
}: {
  filters: AppliedFilter[];
  max: number;
  onRemove: (key: string) => void;
  onClear: () => void;
  onShowAll: () => void;
  /** The word count, shown at the right end on desktop. */
  count: string;
}) {
  const shown = filters.slice(0, max);
  const hidden = filters.length - shown.length;
  return (
    <div className="flex items-center gap-2">
      {shown.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          onClick={() => onRemove(key)}
          aria-label={`Remove filter: ${label}`}
          className={`${chip} shrink border-line bg-surface text-ink hover:bg-accent`}
        >
          <span className="truncate">{label}</span>
          <X aria-hidden className="size-3.5 shrink-0 text-ink-2" />
        </button>
      ))}
      {hidden > 0 && (
        <button
          type="button"
          onClick={onShowAll}
          className={`${chip} shrink-0 border-brand bg-brand-wash text-brand-ink`}
        >
          +{hidden} more
        </button>
      )}
      <button
        type="button"
        onClick={onClear}
        className="relative shrink-0 px-1 text-sm font-semibold text-ink-2 hover:text-ink after:absolute after:-inset-y-3 after:inset-x-0 after:content-[''] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
      >
        Clear<span className="max-md:hidden"> all</span>
      </button>
      <span aria-hidden className="ml-auto hidden shrink-0 text-ink-2 md:block">
        {count}
      </span>
    </div>
  );
}
