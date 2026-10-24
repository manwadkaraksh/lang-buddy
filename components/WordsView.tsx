"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { deleteWord, restoreWord } from "@/app/(app)/words/actions";
import { FilterChips } from "@/components/FilterChips";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { SegmentedControl } from "@/components/SegmentedControl";
import { SORT_OPTIONS, WordFilters } from "@/components/WordFilters";
import { WordGridCard } from "@/components/WordGridCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ShowMore } from "@/components/ShowMore";
import { VIEW_MODES, ViewToggle } from "@/components/ViewToggle";
import { WordListRow } from "@/components/WordListRow";
import { Select } from "@/components/ui/select";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useStoredChoice } from "@/hooks/use-stored-choice";
import { useWindowedList } from "@/hooks/use-windowed-list";
import { WINDOW_SIZE } from "@/lib/collection/window";
import type { CourseIndex } from "@/lib/notes/browse";
import { isSingleWord } from "@/lib/words/dictionary-search";
import {
  NO_FILTERS,
  appliedFilters,
  countBySource,
  countLessonWords,
  listWords,
  withoutFilter,
  wordTypes,
  type ArticleFilter,
  type SortMode,
} from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";

const spellingsOf = (word: SavedWord) => [word.german, word.lemma, ...word.forms];

const ARTICLES: { value: ArticleFilter; label: string; lang?: string }[] = [
  { value: "all", label: "All" },
  { value: "der", label: "der", lang: "de" },
  { value: "die", label: "die", lang: "de" },
  { value: "das", label: "das", lang: "de" },
];

const countLabel = (count: number) => `${count} ${count === 1 ? "word" : "words"}`;

/**
 * The Words view of the Collection tab (the Wortschatz). `switcher` is the Words | Notes switch,
 * which sits beside the title on desktop and above it on phones.
 */
export function WordsView({ initialWords, course, switcher }: { initialWords: SavedWord[]; course: CourseIndex; switcher: React.ReactNode }) {
  const saved = useSavedWords();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [words, setWords] = useState(initialWords);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [sort, setSort] = useState<SortMode>("newest");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const summaryRef = useRef<HTMLParagraphElement>(null);

  const visible = useMemo(() => listWords(words, query, filters, sort), [words, query, filters, sort]);
  const applied = appliedFilters(filters, course);
  // Search, filters and sort run on every word first; only then is the result cut to one page at a time.
  const pageSize = isDesktop ? WINDOW_SIZE.desktop : WINDOW_SIZE.phone;
  const page = useWindowedList(visible, JSON.stringify([query, filters, sort]), pageSize);
  const [view, setView] = useStoredChoice("lb-words-view", VIEW_MODES, "cards");
  const lessonWordCount = useMemo(() => countLessonWords(words), [words]);
  const isFiltering = query.trim() !== "" || applied.length > 0 || filters.article !== "all";
  const types = useMemo(() => wordTypes(words), [words]);
  const sourceCounts = useMemo(() => countBySource(words), [words]);

  function clearFilters() {
    setFilters(NO_FILTERS);
  }

  async function handleDelete(word: SavedWord) {
    const result = await deleteWord(word.id);
    if (!result.ok) {
      toast("We couldn't delete that word. Try again.");
      return;
    }
    setWords((prev) => prev.filter((w) => w.id !== word.id));
    saved.unmark(spellingsOf(word), word.entryId);
    // The button that had focus is gone, so keep keyboard users in the list.
    summaryRef.current?.focus();

    toast("Word deleted", {
      description: word.lemma,
      duration: 6000,
      action: {
        label: "Undo",
        onClick: async () => {
          const restored = await restoreWord(result.snapshot);
          if (restored.ok) {
            setWords((prev) => [...prev, { ...result.snapshot, forms: word.forms }]);
            saved.markSaved(spellingsOf(word), word.entryId);
          } else {
            toast("We couldn't bring that word back. You can save it again from a tutor reply.");
          }
        },
      },
    });
  }

  return (
    <section className="space-y-4">
      {/* The switch comes first so it sits above the title on phones; on desktop the row is reversed to put it at the right. */}
      <header className="flex flex-col gap-4 md:flex-row-reverse md:items-end md:justify-between">
        <div className="max-md:[&>nav]:flex max-md:[&_a]:flex-1">{switcher}</div>
        <div className="flex items-baseline justify-between gap-3 md:block">
          <div>
            <h1 className="font-german text-title-lg">Words</h1>
            <p className="hidden text-ink-2 md:block">
              <span lang="de">Wortschatz</span> · every word you have saved, ready to practise
            </p>
          </div>
          {words.length > 0 && (
            <p aria-hidden className="text-ink-2 md:hidden">
              {countLabel(visible.length)}
            </p>
          )}
        </div>
      </header>

      {words.length === 0 ? (
        <div className="space-y-2 rounded-lg border bg-surface p-4">
          <p>Tap any German word in a tutor reply to save it here.</p>
          <Link
            href="/ask"
            className="inline-flex min-h-11 items-center text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            Go to Ask
          </Link>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-2 md:max-lg:flex-wrap md:gap-3">
            <div className="relative min-w-0 flex-1 md:max-lg:basis-full">
              <Label htmlFor="word-search" className="sr-only">
                Search your words
              </Label>
              <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-2" />
              <Input
                id="word-search"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search German or English"
                className="pl-11"
              />
            </div>
            <WordFilters
              open={isFilterOpen}
              onOpenChange={setIsFilterOpen}
              activeCount={applied.length}
              filters={filters}
              onChange={setFilters}
              onReset={clearFilters}
              types={types}
              total={words.length}
              sourceCounts={sourceCounts}
              resultCount={visible.length}
              sort={sort}
              onSortChange={setSort}
              course={course}
              lessonWordCount={lessonWordCount}
            />
            <div className="hidden md:block">
              <Label htmlFor="word-sort" className="sr-only">
                Sort by
              </Label>
              <Select
                id="word-sort"
                value={sort}
                options={SORT_OPTIONS}
                onValueChange={(value) => setSort(value as SortMode)}
                className="w-44"
              />
            </div>
          </div>

          {applied.length > 0 && (
            <FilterChips
              filters={applied}
              max={isDesktop ? 4 : 2}
              onRemove={(key) => setFilters((prev) => withoutFilter(prev, key))}
              onClear={clearFilters}
              onShowAll={() => setIsFilterOpen(true)}
              count={countLabel(visible.length)}
            />
          )}

          {filters.type === "noun" && (
            <SegmentedControl
              label="Article"
              options={ARTICLES}
              value={filters.article}
              onChange={(article) => setFilters((prev) => ({ ...prev, article }))}
            />
          )}

          {/* Announces the new count whenever search or filters change; also where focus lands after a delete. */}
          <p ref={summaryRef} tabIndex={-1} role="status" className="sr-only">
            {countLabel(visible.length)}
            {isFiltering && ` of ${words.length}`}
          </p>

          {visible.length === 0 ? (
            <div className="space-y-2 rounded-lg border bg-surface p-4">
              <p>No words match your search.</p>
              {isSingleWord(query) && (
                <Link
                  href={`/dictionary?q=${encodeURIComponent(query.trim())}`}
                  className="flex min-h-11 items-center text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  Look up &ldquo;{query.trim()}&rdquo; in the Dictionary
                </Link>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setQuery("");
                  clearFilters();
                }}
              >
                Clear search and filters
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <p aria-hidden className="text-sm text-ink-2 max-md:hidden">
                  {countLabel(visible.length)}
                </p>
                <div className="ml-auto">
                  <ViewToggle value={view} onChange={setView} />
                </div>
              </div>
              {view === "cards" ? (
                <ul className="grid grid-cols-2 gap-2.5 md:grid-cols-[repeat(auto-fill,minmax(240px,1fr))] md:gap-3">
                  {page.shown.map((word) => (
                    <WordGridCard key={word.id} word={word} onDelete={handleDelete} />
                  ))}
                </ul>
              ) : (
                <ul className="overflow-hidden rounded-lg border border-line bg-surface">
                  {page.shown.map((word) => (
                    <WordListRow key={word.id} word={word} onDelete={handleDelete} />
                  ))}
                </ul>
              )}
              <ShowMore shown={page.shown.length} total={page.total} size={pageSize} noun={{ one: "word", many: "words" }} onShowMore={page.showMore} />
            </>
          )}
        </>
      )}
    </section>
  );
}
