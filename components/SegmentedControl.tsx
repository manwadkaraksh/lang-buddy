import { cn } from "@/lib/utils";

/**
 * A row of buttons where one is chosen (All · der · die · das, All · Curated · Personal). The chosen one is
 * marked with aria-pressed and a green wash. Use `isFullWidth` to make the segments share the row.
 */
export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  isFullWidth = false,
}: {
  label: string;
  options: readonly { value: T; label: string; lang?: string }[];
  value: T;
  onChange: (value: T) => void;
  isFullWidth?: boolean;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn("rounded-full border border-line bg-surface p-1", isFullWidth ? "flex" : "inline-flex")}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            lang={option.lang}
            onClick={() => onChange(option.value)}
            className={cn(
              "min-h-11 rounded-full px-4 text-sm font-semibold transition-colors",
              isFullWidth ? "flex-1" : "min-w-16",
              "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
              isSelected ? "bg-brand-wash text-brand-ink" : "text-ink-2 hover:bg-accent",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
