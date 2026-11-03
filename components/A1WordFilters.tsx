"use client";

import { FilterOptionButton, FilterPopover, sectionLabel } from "@/components/FilterPopover";
import { THEME_LABELS, TYPE_LABELS, type A1Browse, type A1Theme, type A1Type } from "@/lib/vocabulary/browse";

/** The Filters button and panel of the A1 word list: word type, theme, and whether it is saved yet. */
export function A1WordFilters({
  open,
  onOpenChange,
  browse,
  onChange,
  activeCount,
  typeCounts,
  themeCounts,
  savedCounts,
  knownCounts,
  resultCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  browse: A1Browse;
  onChange: (browse: A1Browse) => void;
  activeCount: number;
  typeCounts: Record<A1Type, number>;
  themeCounts: Record<A1Theme, number>;
  /** Every item, and the words not in the Collection yet (phrases cannot be saved, so they are not counted there). */
  savedCounts: { all: number; unsaved: number };
  /** Null when the A1 quiz cannot run yet: the Learning section is left out. */
  knownCounts: { all: number; unknown: number } | null;
  /** How many the list will show with these filters, for the footer button. */
  resultCount: number;
}) {
  return (
    <FilterPopover
      open={open}
      onOpenChange={onOpenChange}
      activeCount={activeCount}
      onReset={() => onChange({ ...browse, type: null, theme: null, isUnsavedOnly: false, isUnknownOnly: false })}
      doneLabel={`Show ${resultCount} ${resultCount === 1 ? "word" : "words"}`}
    >
      {() => (
        <>
          <fieldset>
            <legend className={`${sectionLabel} mb-2`}>Type</legend>
            <div className="grid grid-cols-2 gap-2">
              {(Object.keys(TYPE_LABELS) as A1Type[]).map((type) => (
                <FilterOptionButton
                  key={type}
                  label={TYPE_LABELS[type]}
                  count={typeCounts[type]}
                  isSelected={browse.type === type}
                  onClick={() => onChange({ ...browse, type: browse.type === type ? null : type })}
                />
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className={`${sectionLabel} mb-2`}>Theme</legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {(Object.keys(THEME_LABELS) as A1Theme[]).map((theme) => (
                <FilterOptionButton
                  key={theme}
                  label={THEME_LABELS[theme]}
                  count={themeCounts[theme]}
                  isSelected={browse.theme === theme}
                  onClick={() => onChange({ ...browse, theme: browse.theme === theme ? null : theme })}
                />
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className={`${sectionLabel} mb-2`}>Saved</legend>
            <div className="grid grid-cols-2 gap-2">
              <FilterOptionButton
                label="All"
                count={savedCounts.all}
                isSelected={!browse.isUnsavedOnly}
                onClick={() => onChange({ ...browse, isUnsavedOnly: false })}
              />
              <FilterOptionButton
                label="Not saved yet"
                count={savedCounts.unsaved}
                isSelected={browse.isUnsavedOnly}
                onClick={() => onChange({ ...browse, isUnsavedOnly: true })}
              />
            </div>
          </fieldset>

          {knownCounts && (
            <fieldset>
              <legend className={`${sectionLabel} mb-2`}>Learning</legend>
              <div className="grid grid-cols-2 gap-2">
                <FilterOptionButton
                  label="All"
                  count={knownCounts.all}
                  isSelected={!browse.isUnknownOnly}
                  onClick={() => onChange({ ...browse, isUnknownOnly: false })}
                />
                <FilterOptionButton
                  label="Not known yet"
                  count={knownCounts.unknown}
                  isSelected={browse.isUnknownOnly}
                  onClick={() => onChange({ ...browse, isUnknownOnly: true })}
                />
              </div>
            </fieldset>
          )}
        </>
      )}
    </FilterPopover>
  );
}
