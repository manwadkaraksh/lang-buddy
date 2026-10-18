"use client";

import { useId } from "react";
import Link from "next/link";
import { Check, Volume2 } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import { useSaveWord } from "@/hooks/use-save-word";
import { conjugationHref } from "@/lib/words/conjugation-link";
import { entryLabel, inflectionsFor, sensesFor } from "@/lib/words/entry-content";
import type { WordEntry } from "@/lib/words/types";

const SECTION = "p-5 md:p-6";
const SECTION_LABEL = "text-label uppercase text-ink-2";

/**
 * One dictionary entry in full, as one card with four parts: the word and its meaning, the numbered
 * meanings with examples, the forms, and Save. The German word is the biggest text, the headline meaning is
 * a step smaller and bold, and examples are plain text under each meaning. Several cards can appear for a search
 * (essen the verb and Essen the noun); each is a separate word with its own filled Save button.
 */
export function DictionaryEntryCard({ entry }: { entry: WordEntry }) {
  const saved = useSavedWords();
  const { save, isSaving, saveFailed } = useSaveWord();
  const id = useId();
  const isSaved = saved.isEntrySaved(entry.id);
  const senses = sensesFor(entry);
  const inflections = inflectionsFor(entry);
  const isVerb = entry.partOfSpeech === "verb";
  const hasForms = inflections.length > 0 || Boolean(entry.note) || isVerb;

  return (
    <article className="divide-y divide-line overflow-hidden rounded-lg border bg-surface">
      <header className={`${SECTION} flex items-start justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <p className={SECTION_LABEL}>{entryLabel(entry)}</p>
          <h2 lang="de" className="text-title-lg break-words">
            {entry.article && <ArticlePill article={entry.article} className="mr-2 align-middle" />}
            {entry.lemma}
          </h2>
          <p className="text-title break-words">{entry.english}</p>
        </div>
        {/* Audio arrives in Milestone 5 (8.10). */}
        <Button type="button" variant="outline" size="sm" disabled aria-label={`Listen to ${entry.lemma} (coming soon)`}>
          <Volume2 aria-hidden /> Listen
        </Button>
      </header>

      {senses.length > 0 && (
        <section aria-labelledby={`${id}-meanings`} className={SECTION}>
          <h3 id={`${id}-meanings`} className={SECTION_LABEL}>
            Meanings
          </h3>
          {/* role="list": Safari and VoiceOver drop list semantics once the markers are removed. */}
          {/* eslint-disable-next-line jsx-a11y/no-redundant-roles */}
          <ol role="list" className="mt-4 space-y-5">
            {senses.map((sense, index) => (
              <li key={index} className="grid grid-cols-[1.75rem_1fr] gap-3">
                <span
                  aria-hidden
                  className="mt-0.5 grid size-7 place-items-center rounded-full border border-line text-xs font-semibold text-ink-2"
                >
                  {index + 1}
                </span>
                <div className="min-w-0 space-y-1">
                  <p>
                    <span className="font-bold">{sense.meaning}</span>
                    {sense.hint && <span className="text-sm text-ink-2"> {sense.hint}</span>}
                  </p>
                  <p>
                    <TappableText text={sense.german} emphasis={sense.focus} source="dictionary" />
                  </p>
                  {sense.english && <p className="text-sm text-ink-2">{sense.english}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {hasForms && (
        <section aria-labelledby={`${id}-forms`} className={`${SECTION} space-y-4`}>
          <h3 id={`${id}-forms`} className={SECTION_LABEL}>
            Forms
          </h3>
          {inflections.length > 0 && (
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
              {inflections.map((form) => (
                <div key={form.label} className="min-w-0">
                  <dt className="text-sm text-ink-2">{form.label}</dt>
                  <dd lang="de" className="break-words font-semibold">
                    {form.label === "Plural" && <ArticlePill article="die" className="mr-2" />}
                    {form.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
          {entry.note && <p className="rounded-md bg-brand-wash p-3 text-sm">{entry.note}</p>}
          {isVerb && (
            <Link
              href={conjugationHref(entry.lemma)}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              See full conjugation
            </Link>
          )}
        </section>
      )}

      <footer className={`${SECTION} flex flex-wrap items-center gap-x-4 gap-y-2`}>
        {isSaved ? (
          <Button type="button" variant="outline" disabled>
            <Check aria-hidden /> Saved
          </Button>
        ) : (
          <Button
            type="button"
            onClick={() => void save({ entry, german: entry.lemma, source: "dictionary" })}
            disabled={isSaving}
          >
            {isSaving ? (
              "Saving…"
            ) : (
              <>
                Save to Collection<span className="sr-only"> ({entry.lemma})</span>
              </>
            )}
          </Button>
        )}
        <p className="text-sm text-ink-2">
          {isSaved ? "This word is in your Collection." : "Saves the word to your Collection to practise."}
        </p>
        {saveFailed && (
          <p role="alert" className="basis-full">
            We couldn&apos;t save that word. Try again.
          </p>
        )}
      </footer>
    </article>
  );
}
