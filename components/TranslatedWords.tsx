"use client";

import { Bookmark, BookmarkCheck } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { Button } from "@/components/ui/button";
import { useSaveWord } from "@/hooks/use-save-word";
import { splitHint } from "@/lib/translator/hint";
import type { TranslatedWord } from "@/lib/translator/types";

/** One word: its article and base form, what it means in this sentence, and a bookmark that saves it to the Collection. */
function WordRow({ word }: { word: TranslatedWord }) {
  const saved = useSavedWords();
  const { save, isSaving, saveFailed } = useSaveWord();
  const { entry, meaning } = word;
  const isSaved = saved.isEntrySaved(entry.id);

  return (
    <li className="border-b border-line py-2 max-md:last:border-b-0">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p lang="de" className="break-words font-semibold">
            {entry.article && <ArticlePill article={entry.article} className="mr-2 align-middle" />}
            {entry.lemma}
          </p>
          <p className="text-sm text-ink-2">{meaning}</p>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={isSaved || isSaving}
          // A saved word is shown clearly as saved, not dimmed like an unavailable button.
          className={isSaved ? "disabled:opacity-100" : undefined}
          aria-label={isSaved ? `${entry.lemma} is in your Collection` : `Save ${entry.lemma} to Collection`}
          onClick={() => void save({ entry, german: entry.lemma, source: "translator" })}
        >
          {isSaved ? <BookmarkCheck aria-hidden className="text-brand-ink" /> : <Bookmark aria-hidden />}
        </Button>
      </div>
      {saveFailed && (
        <p role="alert" className="pb-1 text-sm">
          We couldn&apos;t save that word. Try again.
        </p>
      )}
    </li>
  );
}

/**
 * "Words in this sentence": the German words worth learning, each with a bookmark to save it, and one grammar
 * hint with the part to notice in bold. Shown under a translation; nothing shows if there is nothing to show.
 */
export function TranslatedWords({ words, hint }: { words: TranslatedWord[]; hint: string | null }) {
  if (words.length === 0 && !hint) return null;

  return (
    <section aria-labelledby="translated-words" className="rounded-lg border bg-surface p-5">
      <h2 id="translated-words" className="text-label uppercase text-ink-2">
        Words in this sentence
      </h2>
      {words.length > 0 && (
        <ul className="mt-2 grid gap-x-8 md:grid-cols-3">
          {words.map((word) => (
            <WordRow key={word.entry.id} word={word} />
          ))}
        </ul>
      )}
      {hint && (
        <p className="mt-4 rounded-md bg-brand-wash p-3 text-sm">
          {splitHint(hint).map((part, index) =>
            part.isBold ? (
              <strong key={index} lang="de" className="font-bold">
                {part.text}
              </strong>
            ) : (
              <span key={index}>{part.text}</span>
            ),
          )}
        </p>
      )}
    </section>
  );
}
