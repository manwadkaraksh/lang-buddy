"use client";

import { useId } from "react";
import { FilterOptionButton, FilterPopover, focusRing, sectionLabel } from "@/components/FilterPopover";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Select } from "@/components/ui/select";
import {
  NOTE_DATE_LABELS,
  NOTE_SORT_OPTIONS,
  topicLabel,
  type NoteBrowse,
  type NoteDateRange,
  type NoteKind,
  type NoteSort,
} from "@/lib/notes/browse";
import type { NoteTopic } from "@/lib/notes/config";
import { cn } from "@/lib/utils";

const KIND_OPTIONS: { value: NoteKind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "curated", label: "Curated" },
  { value: "personal", label: "Personal" },
];

/** The Notes filters: note type, topic, sort (phones) and date, inside the shared Filters panel. */
export function NoteFilters({
  open,
  onOpenChange,
  activeCount,
  browse,
  onChange,
  onReset,
  topics,
  total,
  resultCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeCount: number;
  browse: NoteBrowse;
  onChange: (browse: NoteBrowse) => void;
  onReset: () => void;
  topics: { topic: NoteTopic; count: number }[];
  total: number;
  resultCount: number;
}) {
  const sortId = useId();

  return (
    <FilterPopover
      open={open}
      onOpenChange={onOpenChange}
      activeCount={activeCount}
      onReset={onReset}
      doneLabel={`Show ${resultCount} ${resultCount === 1 ? "note" : "notes"}`}
      desktopDoneVariant="outline"
    >
      {(isSheet) => (
        <>
          <div className="space-y-2">
            <p className={sectionLabel}>Note type</p>
            <SegmentedControl
              label="Note type"
              options={KIND_OPTIONS}
              value={browse.kind}
              onChange={(kind) => onChange({ ...browse, kind })}
              isFullWidth
            />
          </div>

          <fieldset className="space-y-2">
            <legend className={`${sectionLabel} mb-2`}>Topic</legend>
            <div className="grid grid-cols-2 gap-2">
              <FilterOptionButton
                label="All topics"
                count={total}
                isSelected={browse.topic === "all"}
                onClick={() => onChange({ ...browse, topic: "all" })}
              />
              {topics.map(({ topic, count }) => (
                <FilterOptionButton
                  key={topic}
                  label={topicLabel(topic)}
                  count={count}
                  isSelected={browse.topic === topic}
                  onClick={() => onChange({ ...browse, topic })}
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
              <Select
                id={sortId}
                value={browse.sort}
                onChange={(e) => onChange({ ...browse, sort: e.target.value as NoteSort })}
              >
                {NOTE_SORT_OPTIONS.map(({ value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </div>
          )}

          <fieldset>
            <legend className={`${sectionLabel} mb-1`}>Date</legend>
            <ul>
              {(["any", "7", "30"] as NoteDateRange[]).map((range) => (
                <li key={range}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3">
                    <input
                      type="radio"
                      name={`note-date-${isSheet ? "sheet" : "popover"}`}
                      checked={browse.date === range}
                      onChange={() => onChange({ ...browse, date: range })}
                      className={cn("size-5 accent-brand", focusRing)}
                    />
                    {range === "any" ? "Any time" : NOTE_DATE_LABELS[range]}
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
