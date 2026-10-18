"use client";

import { useEffect, useId, useRef } from "react";
import { Drawer } from "vaul";
import { SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import {
  SAVED_LABELS,
  SOURCE_LABELS,
  typeLabel,
  withType,
  type SavedPeriod,
  type SortMode,
  type WordFilters as Filters,
} from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";

export const SORT_OPTIONS: { value: SortMode; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "az", label: "A to Z" },
  { value: "needs-practice", label: "Needs practice" },
];

type Source = SavedWord["source"];

const sectionLabel = "text-label uppercase text-ink-2";
const focusRing = "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

type PanelProps = {
  filters: Filters;
  onChange: (filters: Filters) => void;
  onReset: () => void;
  onClose: () => void;
  types: { key: string; count: number }[];
  total: number;
  sourceCounts: Record<Source, number>;
  resultCount: number;
  /** Sort lives in the panel on phones only; on desktop it sits next to the search. */
  sort: SortMode | null;
  onSortChange: (sort: SortMode) => void;
  isSheet: boolean;
};

function TypeButton({ label, count, isSelected, onClick }: { label: string; count: number; isSelected: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={isSelected}
      onClick={onClick}
      className={cn(
        "flex min-h-11 items-center justify-between gap-2 rounded-md border px-3 text-left text-sm font-semibold transition-colors",
        focusRing,
        isSelected ? "border-brand bg-brand-wash text-brand-ink" : "border-line bg-surface hover:bg-accent",
      )}
    >
      {label}
      <span className={cn("text-xs font-medium", isSelected ? "text-brand-ink" : "text-ink-2")}>{count}</span>
    </button>
  );
}

function Panel({ filters, onChange, onReset, onClose, types, total, sourceCounts, resultCount, sort, onSortChange, isSheet }: PanelProps) {
  const sortId = useId();
  const Heading = isSheet ? Drawer.Title : "h2";

  function toggleSource(source: Source, isOn: boolean) {
    const sources = isOn ? [...filters.sources, source] : filters.sources.filter((s) => s !== source);
    onChange({ ...filters, sources });
  }

  return (
    <>
      <div className="flex items-center justify-between gap-2 px-5 pb-2 pt-1 md:pt-4">
        <Heading className="text-title">Filters</Heading>
        <button
          type="button"
          onClick={onReset}
          className={cn("relative px-1 text-sm font-semibold text-ink-2 hover:text-ink after:absolute after:-inset-y-3 after:-inset-x-1 after:content-['']", focusRing)}
        >
          Reset
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-5 py-3">
        <fieldset className="space-y-2">
          <legend className={cn(sectionLabel, "mb-2")}>Word type</legend>
          <div className="grid grid-cols-2 gap-2">
            <TypeButton label="All" count={total} isSelected={filters.type === "all"} onClick={() => onChange(withType(filters, "all"))} />
            {types.map(({ key, count }) => (
              <TypeButton
                key={key}
                label={typeLabel(key)}
                count={count}
                isSelected={filters.type === key}
                onClick={() => onChange(withType(filters, key))}
              />
            ))}
          </div>
        </fieldset>

        {sort !== null && (
          <div className="space-y-2">
            <label htmlFor={sortId} className={cn(sectionLabel, "block")}>
              Sort by
            </label>
            <Select id={sortId} value={sort} onChange={(e) => onSortChange(e.target.value as SortMode)}>
              {SORT_OPTIONS.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </div>
        )}

        <fieldset>
          <legend className={cn(sectionLabel, "mb-1")}>Source</legend>
          <ul>
            {(Object.keys(SOURCE_LABELS) as Source[]).map((source) => (
              <li key={source}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 border-b border-line last:border-b-0">
                  <input
                    type="checkbox"
                    checked={filters.sources.includes(source)}
                    onChange={(e) => toggleSource(source, e.target.checked)}
                    className={cn("size-5 accent-brand", focusRing)}
                  />
                  <span className="flex-1">{SOURCE_LABELS[source]}</span>
                  <span className="text-sm text-ink-2">{sourceCounts[source]}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <fieldset>
          <legend className={cn(sectionLabel, "mb-1")}>Saved</legend>
          <ul>
            {(["any", "week", "month"] as SavedPeriod[]).map((period) => (
              <li key={period}>
                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="radio"
                    name={`saved-${isSheet ? "sheet" : "popover"}`}
                    checked={filters.saved === period}
                    onChange={() => onChange({ ...filters, saved: period })}
                    className={cn("size-5 accent-brand", focusRing)}
                  />
                  {period === "any" ? "Any time" : SAVED_LABELS[period]}
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
      </div>

      <div className="border-t border-line p-4">
        <Button type="button" className="w-full" onClick={onClose}>
          Show {resultCount} {resultCount === 1 ? "word" : "words"}
        </Button>
      </div>
    </>
  );
}

/**
 * The Filters button and its panel: a popover under the button on desktop, a bottom sheet on phones.
 * Open state lives in the parent so the "+N more" chip can open it too.
 */
export function WordFilters({
  open,
  onOpenChange,
  activeCount,
  ...panel
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** How many filters are on, shown on the button. */
  activeCount: number;
} & Omit<PanelProps, "isSheet" | "onClose" | "sort"> & { sort: SortMode }) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const isPopoverOpen = open && isDesktop;

  function close() {
    onOpenChange(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!isPopoverOpen) return;
    popoverRef.current?.focus();
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }
    function handlePointerDown(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) onOpenChange(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
    // close() only calls stable refs and the parent's setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPopoverOpen]);

  const panelProps = { ...panel, onClose: close };

  return (
    <div ref={wrapperRef} className="relative">
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => onOpenChange(!open)}
        className={cn(
          "relative h-12 w-12 px-0 text-base md:w-auto md:px-5",
          activeCount > 0 && "border-brand bg-brand-wash text-brand-ink hover:bg-brand-wash",
        )}
      >
        <SlidersHorizontal aria-hidden />
        <span className="sr-only md:not-sr-only">Filters</span>
        {activeCount > 0 && (
          <>
            <span
              aria-hidden
              className="absolute -right-1 -top-1 grid size-5 place-items-center rounded-full bg-primary text-xs font-semibold text-primary-foreground md:static md:size-6"
            >
              {activeCount}
            </span>
            <span className="sr-only">, {activeCount} applied</span>
          </>
        )}
      </Button>

      {isPopoverOpen && (
        <div
          ref={popoverRef}
          role="dialog"
          aria-label="Filters"
          tabIndex={-1}
          className="absolute right-0 top-full z-30 mt-2 flex max-h-[min(36rem,calc(100dvh-12rem))] w-[23.75rem] max-w-[calc(100vw-2rem)] flex-col rounded-lg border bg-surface text-ink shadow-lg outline-none"
        >
          <Panel {...panelProps} isSheet={false} sort={null} />
        </div>
      )}

      {open && !isDesktop && (
        <Drawer.Root open onOpenChange={(next) => !next && onOpenChange(false)} direction="bottom">
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-40 bg-black/30" />
            <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex max-h-[80svh] flex-col rounded-t-sheet border bg-surface pt-3 text-ink shadow-lg outline-none">
              <div aria-hidden className="mx-auto mb-2 h-1.5 w-12 shrink-0 rounded-full bg-line" />
              <Drawer.Description className="sr-only">
                Narrow your saved words by type, source and when you saved them.
              </Drawer.Description>
              <Panel {...panelProps} isSheet />
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      )}
    </div>
  );
}
