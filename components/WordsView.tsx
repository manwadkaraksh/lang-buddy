"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { deleteWord, restoreWord } from "@/app/(app)/words/actions";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { WordRow } from "@/components/WordRow";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { isSingleWord } from "@/lib/words/dictionary-search";
import {
  SOURCE_LABELS,
  listWords,
  type ArticleFilter,
  type SortMode,
  type SourceFilter,
} from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";

const spellingsOf = (word: SavedWord) => [word.german, word.lemma, ...word.forms];

/** The Words view of the Collection tab (the Wortschatz). */
export function WordsView({ initialWords }: { initialWords: SavedWord[] }) {
  const saved = useSavedWords();
  const [words, setWords] = useState(initialWords);
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<SourceFilter>("all");
  const [article, setArticle] = useState<ArticleFilter>("all");
  const [sort, setSort] = useState<SortMode>("newest");
  const summaryRef = useRef<HTMLParagraphElement>(null);

  const visible = useMemo(
    () => listWords(words, query, { source, article }, sort),
    [words, query, source, article, sort],
  );
  const isFiltering = query.trim() !== "" || source !== "all" || article !== "all";

  function clearFilters() {
    setQuery("");
    setSource("all");
    setArticle("all");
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
    <section className="max-w-2xl space-y-4">
      <div>
        <h1 className="font-german text-title-lg">Words</h1>
        <p className="text-ink-2">
          <span lang="de">Wortschatz</span>
        </p>
      </div>

      {words.length === 0 ? (
        <div className="space-y-2 rounded-lg border bg-surface p-4">
          <p>Tap any German word in a tutor reply to save it here.</p>
          <Link
            href="/ask"
            className="inline-flex min-h-11 items-center text-senf-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
          >
            Go to Ask
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3 rounded-lg border bg-surface p-4">
            <div className="space-y-2">
              <Label htmlFor="word-search">Search your words</Label>
              <Input
                id="word-search"
                type="search"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="German or English"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="word-source">Source</Label>
                <Select id="word-source" value={source} onChange={(e) => setSource(e.target.value as SourceFilter)}>
                  <option value="all">All sources</option>
                  {Object.entries(SOURCE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="word-article">Article</Label>
                <Select
                  id="word-article"
                  value={article}
                  onChange={(e) => setArticle(e.target.value as ArticleFilter)}
                >
                  <option value="all">All articles</option>
                  <option value="der">der</option>
                  <option value="die">die</option>
                  <option value="das">das</option>
                  <option value="none">No article</option>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="word-sort">Sort by</Label>
                <Select id="word-sort" value={sort} onChange={(e) => setSort(e.target.value as SortMode)}>
                  <option value="newest">Newest first</option>
                  <option value="needs-practice">Needs practice</option>
                </Select>
              </div>
            </div>
          </div>

          {/* Announces the new count whenever search or filters change; also where focus lands after a delete. */}
          <p ref={summaryRef} tabIndex={-1} role="status" className="text-ink-2 outline-none">
            {visible.length} {visible.length === 1 ? "word" : "words"}
            {isFiltering && ` of ${words.length}`}
          </p>

          {visible.length === 0 ? (
            <div className="space-y-2 rounded-lg border bg-surface p-4">
              <p>No words match your search.</p>
              {isSingleWord(query) && (
                <Link
                  href={`/dictionary?q=${encodeURIComponent(query.trim())}`}
                  className="flex min-h-11 items-center text-senf-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
                >
                  Look up &ldquo;{query.trim()}&rdquo; in the Dictionary
                </Link>
              )}
              <Button type="button" variant="outline" onClick={clearFilters}>
                Clear search and filters
              </Button>
            </div>
          ) : (
            <ul className="space-y-3">
              {visible.map((word) => (
                <WordRow key={word.id} word={word} onDelete={handleDelete} />
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
