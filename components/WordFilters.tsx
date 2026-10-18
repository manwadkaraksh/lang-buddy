"use client";

import { useId } from "react";
import { FilterOptionButton, FilterPopover, focusRing, sectionLabel } from "@/components/FilterPopover";
import { Select } from "@/components/ui/select";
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

/** The Words filters: word type, sort (phones), source and when it was saved, inside the shared Filters panel. */
export function WordFilters({
  open,
  onOpenChange,
  activeCount,
  filters,
  onChange,
  onReset,
  types,
  total,
  sourceCounts,
  resultCount,
  sort,
  onSortChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeCount: number;
  filters: Filters;
  onChange: (filters: Filters) => void;
  onReset: () => void;
  types: { key: string; count: number }[];
  total: number;
  sourceCounts: Record<Source, number>;
  resultCount: number;
  sort: SortMode;
  onSortChange: (sort: SortMode) => void;
}) {
  const sortId = useId();

  function toggleSource(source: Source, isOn: boolean) {
    const sources = isOn ? [...filters.sources, source] : filters.sources.filter((s) => s !== source);
    onChange({ ...filters, sources });
  }

  return (
    <FilterPopover
      open={open}
      onOpenChange={onOpenChange}
      activeCount={activeCount}
      onReset={onReset}
      doneLabel={`Show ${resultCount} ${resultCount === 1 ? "word" : "words"}`}
    >
      {(isSheet) => (
        <>
          <fieldset className="space-y-2">
            <legend className={`${sectionLabel} mb-2`}>Word type</legend>
            <div className="grid grid-cols-2 gap-2">
              <FilterOptionButton
                label="All"
                count={total}
                isSelected={filters.type === "all"}
                onClick={() => onChange(withType(filters, "all"))}
              />
              {types.map(({ key, count }) => (
                <FilterOptionButton
                  key={key}
                  label={typeLabel(key)}
                  count={count}
                  isSelected={filters.type === key}
                  onClick={() => onChange(withType(filters, key))}
                />
              ))}
            </div>
          </fieldset>

          {/* On desktop Sort sits beside the Filters button, so the panel only has it on phones. */}
          {isSheet && (
            <div className="space-y-2">
              <label htmlFor={sortId} className={`${sectionLabel} block`}>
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
            <legend className={`${sectionLabel} mb-1`}>Source</legend>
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
            <legend className={`${sectionLabel} mb-1`}>Saved</legend>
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
        </>
      )}
    </FilterPopover>
  );
}
