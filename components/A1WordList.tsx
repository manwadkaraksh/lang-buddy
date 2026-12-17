"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { A1LetterStrip } from "@/components/A1LetterStrip";
import { A1WordDialog } from "@/components/A1WordDialog";
import { A1WordFilters } from "@/components/A1WordFilters";
import { A1WordRow } from "@/components/A1WordRow";
import { BackLink } from "@/components/BackLink";
import { FilterChips } from "@/components/FilterChips";
import { SearchInput } from "@/components/SearchInput";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useMediaQuery } from "@/hooks/use-media-query";
import { isSingleWord } from "@/lib/words/dictionary-search";
import {
  NO_A1_BROWSE,
  THEME_LABELS,
  TYPE_LABELS,
  a1BrowseParams,
  appliedA1Filters,
  filterRows,
  lettersOf,
  levelLabel,
  visibleRows,
  withoutA1Filter,
  type A1Browse,
  type A1Row,
  type A1Theme,
  type A1Type,
  type VocabularyLevel,
} from "@/lib/vocabulary/browse";

const LINK =
  "inline-flex min-h-11 items-center text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function countBy<K extends string>(rows: A1Row[], keys: K[], keyOf: (row: A1Row) => K): Record<K, number> {
  const counts = Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
  for (const row of rows) counts[keyOf(row)] += 1;
  return counts;
}

/**
 * Practice → A1 word list: every word and phrase the A1 level needs, from A to Z. One letter at a time, like a printed
 * dictionary; a search looks through every letter. Type, theme and saved filters; choices are kept in the address bar.
 * A row opens the word's card. The Dictionary itself is separate and has every German word.
 */
export function A1WordList({
  level,
  rows,
  initialBrowse,
  knownIds,
}: {
  level: VocabularyLevel;
  rows: A1Row[];
  initialBrowse: A1Browse;
  /** Items known from the A1 quiz; null before the quiz can run. */
  knownIds: string[] | null;
}) {
  const name = levelLabel(level);
  const saved = useSavedWords();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [browse, setBrowse] = useState(initialBrowse);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [openRow, setOpenRow] = useState<A1Row | null>(null);
  const returnFocusTo = useRef<HTMLButtonElement | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const letters = useMemo(() => lettersOf(rows), [rows]);
  const isSavedRow = useCallback((row: A1Row) => !!row.lemma && saved.isSaved(row.lemma), [saved]);
  const known = useMemo(() => new Set(knownIds ?? []), [knownIds]);
  const isKnownRow = useCallback((row: A1Row) => known.has(row.id), [known]);
  const filtered = useMemo(() => filterRows(rows, browse, isSavedRow, isKnownRow), [rows, browse, isSavedRow, isKnownRow]);
  const visible = useMemo(() => visibleRows(filtered, browse), [filtered, browse]);
  const applied = appliedA1Filters(browse);
  const isSearching = browse.query.trim() !== "";

  const typeCounts = useMemo(() => countBy(rows, Object.keys(TYPE_LABELS) as A1Type[], (row) => row.type), [rows]);
  const themeCounts = useMemo(() => countBy(rows, Object.keys(THEME_LABELS) as A1Theme[], (row) => row.theme), [rows]);
  const savedCounts = useMemo(
    () => ({ all: rows.length, unsaved: rows.filter((row) => row.type !== "phrase" && !isSavedRow(row)).length }),
    [rows, isSavedRow],
  );

  // Keep the choices in the address bar, so a reload or Back shows the same page of the list.
  useEffect(() => {
    const params = new URLSearchParams(a1BrowseParams(browse));
    window.history.replaceState(window.history.state, "", `${window.location.pathname}?${params.toString()}`);
  }, [browse]);

  // The list scrolls in its own box, so a new letter, search or filter starts it at the top again.
  useEffect(() => {
    listRef.current?.scrollTo({ top: 0 });
  }, [browse]);

  function chooseLetter(letter: string) {
    setBrowse((prev) => ({ ...prev, letter, query: "" }));
  }

  function open(row: A1Row, button: HTMLButtonElement) {
    returnFocusTo.current = button;
    setOpenRow(row);
  }

  function close() {
    setOpenRow(null);
    setTimeout(() => {
      const target = returnFocusTo.current;
      (target && document.contains(target) ? target : headingRef.current)?.focus();
    }, 0);
  }

  const countText = isSearching
    ? `${plural(visible.length, "result", "results")} for “${browse.query.trim()}”`
    : `${browse.letter} · ${plural(visible.length, "word", "words")}`;

  return (
    // The page fills the screen: everything above the list stays put and only the list scrolls. On a very short
    // screen (a phone on its side, 200% text) the list keeps a usable height and the page scrolls instead.
    <section className="flex min-h-0 flex-1 flex-col gap-5">
      <BackLink href="/practice">Practice</BackLink>

      <header className="space-y-1">
        <h1 className="font-german text-title-lg">{name} word list</h1>
        <p className="text-ink-2">
          The {rows.length.toLocaleString("en")} words and phrases you need for {name}{level === "a2" ? " that are new since A1" : ""}. Looking for another word?{" "}
          <Link href="/dictionary" className="text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
            Search the Dictionary
          </Link>
          .
        </p>
      </header>

      <div className="flex items-center gap-2 md:gap-3">
        <div className="min-w-0 flex-1">
          <Label htmlFor="a1-search" className="sr-only">
            Search the {name} word list
          </Label>
          <SearchInput
            id="a1-search"
            hasIcon
            autoComplete="off"
            value={browse.query}
            onChange={(event) => setBrowse((prev) => ({ ...prev, query: event.target.value }))}
            onClear={() => setBrowse((prev) => ({ ...prev, query: "" }))}
            placeholder={isDesktop ? `Search the ${name} list in German or English` : `Search the ${name} list`}
          />
        </div>
        <A1WordFilters
          open={isFilterOpen}
          onOpenChange={setIsFilterOpen}
          browse={browse}
          onChange={setBrowse}
          activeCount={applied.length}
          typeCounts={typeCounts}
          themeCounts={themeCounts}
          savedCounts={savedCounts}
          knownCounts={knownIds ? { all: rows.length, unknown: rows.length - known.size } : null}
          resultCount={visible.length}
        />
      </div>

      {applied.length > 0 && (
        <FilterChips
          filters={applied}
          max={isDesktop ? 4 : 2}
          onRemove={(key) => setBrowse((prev) => withoutA1Filter(prev, key))}
          onClear={() => setBrowse((prev) => ({ ...NO_A1_BROWSE, letter: prev.letter, query: prev.query }))}
          onShowAll={() => setIsFilterOpen(true)}
          count={plural(visible.length, "word", "words")}
        />
      )}

      <A1LetterStrip letters={letters} selected={isSearching ? null : browse.letter} onSelect={chooseLetter} />

      <div className="flex min-h-[16rem] flex-1 flex-col gap-3">
        <h2 ref={headingRef} tabIndex={-1} className="text-label uppercase text-ink-2 focus-visible:outline-none">
          {countText}
        </h2>
        <p aria-live="polite" className="sr-only">
          {countText}
        </p>

        {visible.length > 0 ? (
          // relative: the hidden "(saved)" labels are absolutely positioned; without it they escape the scrolling list
          // and stretch the whole page below it.
          <ul ref={listRef} className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-lg border border-line bg-surface">
            {visible.map((row) => (
              <A1WordRow key={row.id} row={row} isSaved={isSavedRow(row)} isKnown={isKnownRow(row)} onOpen={open} />
            ))}
          </ul>
        ) : (
          <div className="space-y-2 rounded-lg border border-line bg-surface p-5 md:p-6">
            {isSearching ? (
              <>
                <p>No {name} words match &ldquo;{browse.query.trim()}&rdquo;.</p>
                <div className="flex flex-wrap items-center gap-x-4">
                  {isSingleWord(browse.query.trim()) && (
                    <Link href={`/dictionary?q=${encodeURIComponent(browse.query.trim())}`} className={LINK}>
                      Look it up in the Dictionary
                    </Link>
                  )}
                  <Button type="button" variant="outline" onClick={() => setBrowse((prev) => ({ ...prev, query: "" }))}>
                    Clear search
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p>No words under {browse.letter} with these filters.</p>
                <Button type="button" variant="outline" onClick={() => setBrowse((prev) => ({ ...NO_A1_BROWSE, letter: prev.letter }))}>
                  Clear filters
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {openRow && <A1WordDialog level={level} row={openRow} onClose={close} />}
    </section>
  );
}
