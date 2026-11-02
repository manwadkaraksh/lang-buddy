"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { DictionaryEntryCard } from "@/components/DictionaryEntryCard";
import { SearchInput } from "@/components/SearchInput";
import { UmlautKeys } from "@/components/UmlautKeys";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MAX_TRANSLATE_CHARS, type Direction } from "@/lib/translator/config";
import { MAX_WORD_CHARS } from "@/lib/words/config";
import { isSingleWord } from "@/lib/words/dictionary-search";
import { spellingCaption } from "@/lib/words/umlaut-spellings";
import { fetchLookup, type LookupOutcome } from "@/lib/words/lookup-client";

type Result = { query: string; attempt: number; outcome: LookupOutcome };

/** A link to Translate in Ask with the text filled in. Nothing is sent until the learner presses Translate. */
function TranslatorLink({ text, direction, children }: { text: string; direction: Direction; children: React.ReactNode }) {
  const params = new URLSearchParams({ view: "translator", dir: direction, text: text.slice(0, MAX_TRANSLATE_CHARS) });
  return (
    <Link
      href={`/ask?${params.toString()}`}
      className="flex min-h-11 items-center text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
    >
      {children}
    </Link>
  );
}

/**
 * The Dictionary page. The searched word lives in the URL (?q=), so a search can be linked and
 * Back returns to the previous one. A search runs on submit only, never per keystroke.
 */
export function DictionaryView({ query }: { query: string }) {
  const router = useRouter();
  const [text, setText] = useState(query);
  const searchRef = useRef<HTMLInputElement>(null);
  const [seenQuery, setSeenQuery] = useState(query);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<Result | null>(null);

  // Back and Forward change the URL without touching the input, so keep the two in step.
  if (seenQuery !== query) {
    setSeenQuery(query);
    setText(query);
  }

  const canSearch = query !== "" && query.length <= MAX_WORD_CHARS && isSingleWord(query);
  const outcome = result && result.query === query && result.attempt === attempt ? result.outcome : null;
  const isLoading = canSearch && outcome === null;
  const caption = outcome?.status === "ready" ? spellingCaption(query, outcome.entries.map((entry) => entry.lemma)) : null;

  useEffect(() => {
    if (!canSearch) return;
    let isCurrent = true;
    void fetchLookup(query).then((found) => {
      if (isCurrent) setResult({ query, attempt, outcome: found });
    });
    return () => {
      isCurrent = false;
    };
  }, [canSearch, query, attempt]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const next = text.trim();
    if (!next) return;
    if (next === query) setAttempt((n) => n + 1);
    else router.push(`/dictionary?q=${encodeURIComponent(next)}`);
  }

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-german text-title-lg">Dictionary</h1>
        <p className="text-ink-2">
          <span lang="de">Wörterbuch</span>
        </p>
      </div>

      <form role="search" aria-label="Dictionary" onSubmit={handleSubmit} className="space-y-2">
        <Label htmlFor="dictionary-search">Look up a German word</Label>
        <div className="flex gap-2">
          <SearchInput
            ref={searchRef}
            id="dictionary-search"
            lang="de"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={MAX_WORD_CHARS}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onClear={() => setText("")}
            placeholder="For example Zeitung"
          />
          <Button type="submit" variant="outline">
            <Search aria-hidden /> Search
          </Button>
        </div>
        <UmlautKeys inputRef={searchRef} onValue={setText} />
      </form>

      <div aria-live="polite" aria-busy={isLoading} className="space-y-3">
        {query === "" && (
          <p className="text-ink-2">
            Type a German word to see its article, plural, meaning and an example. Then save it to your Collection.
          </p>
        )}

        {query !== "" && !canSearch && (
          <div className="space-y-1">
            <p>Search one word at a time. For phrases, use Translate.</p>
            <TranslatorLink text={query} direction="de-en">
              Translate this phrase
            </TranslatorLink>
          </div>
        )}

        {isLoading && (
          <div className="divide-y divide-line overflow-hidden rounded-lg border bg-surface">
            <div className="space-y-3 p-5 md:p-6">
              <p className="text-ink-2">Looking up &ldquo;{query}&rdquo;…</p>
              <div aria-hidden className="space-y-2 motion-safe:animate-pulse">
                <div className="h-5 w-1/4 rounded-md bg-line" />
                <div className="h-8 w-2/3 rounded-md bg-line" />
              </div>
            </div>
            <div aria-hidden className="space-y-3 p-5 motion-safe:animate-pulse md:p-6">
              <div className="h-4 w-3/4 rounded-md bg-line" />
              <div className="h-4 w-2/3 rounded-md bg-line" />
              <div className="h-4 w-1/2 rounded-md bg-line" />
            </div>
          </div>
        )}

        {outcome?.status === "not_german" && (
          <div className="space-y-1">
            <p>
              &ldquo;{query}&rdquo; doesn&apos;t look like a German word. Check the spelling, or use Translate to
              find the German for an English word.
            </p>
            <TranslatorLink text={query} direction="en-de">
              Translate &ldquo;{query}&rdquo; to German
            </TranslatorLink>
          </div>
        )}

        {outcome?.status === "error" && (
          <div className="space-y-2">
            <p>{outcome.message}</p>
            <Button type="button" variant="outline" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </Button>
          </div>
        )}

        {outcome?.status === "ready" && (
          <>
            <p className="text-ink-2">
              {outcome.entries.length === 1
                ? "1 entry for "
                : `${outcome.entries.length} entries for `}
              <span lang="de">&ldquo;{query}&rdquo;</span>
              {outcome.entries.length > 1 && !caption && ". More than one word is spelled this way."}
            </p>
            {caption?.kind === "both" && (
              <p className="text-ink-2">
                Showing both spellings: <span lang="de" className="font-semibold">{caption.lemmas[0]}</span> and{" "}
                <span lang="de" className="font-semibold">{caption.lemmas[1]}</span>. They are different words.
              </p>
            )}
            {caption?.kind === "stand-in" && (
              <p className="text-ink-2">
                You wrote it with ae, oe, ue or ss, which is fine. It&apos;s spelled <span lang="de" className="font-semibold">{caption.lemma}</span>.
              </p>
            )}
            <ul className="space-y-3">
              {outcome.entries.map((entry) => (
                <li key={entry.id}>
                  <DictionaryEntryCard entry={entry} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
