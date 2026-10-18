"use client";

import { Check, Volume2 } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import { useSaveWord } from "@/hooks/use-save-word";
import { otherForms } from "@/lib/words/dictionary-search";
import type { WordEntry } from "@/lib/words/types";

/**
 * One dictionary entry in full. Several can appear for a search (essen the verb and Essen the noun),
 * each with its own Save button; only the first uses the filled button, so the screen keeps one.
 */
export function DictionaryEntryCard({ entry, isPrimary }: { entry: WordEntry; isPrimary: boolean }) {
  const saved = useSavedWords();
  const { save, isSaving, saveFailed } = useSaveWord();
  const isSaved = saved.isEntrySaved(entry.id);
  const forms = otherForms(entry);

  return (
    <div className="space-y-3 rounded-lg border bg-surface p-4">
      <div>
        <p className="text-label uppercase text-ink-2">{entry.partOfSpeech}</p>
        <p lang="de" className="font-german text-title-lg break-words">
          {entry.article && <ArticlePill article={entry.article} className="mr-2 align-middle" />}
          {entry.lemma}
        </p>
        {entry.plural && (
          <p lang="de" className="font-german text-german text-ink-2">
            <span className="sr-only">Plural: </span>
            <ArticlePill article="die" className="mr-2" />
            {entry.plural}
          </p>
        )}
        {forms.length > 0 && (
          <p className="text-sm text-ink-2">
            Other forms:{" "}
            <span lang="de" className="font-german">
              {forms.join(", ")}
            </span>
          </p>
        )}
      </div>

      <p>{entry.english}</p>
      <div className="rounded-md bg-brand-wash p-3">
        <p className="text-label uppercase text-ink-2">Example</p>
        <p className="text-german">
          <TappableText text={entry.example} source="dictionary" />
        </p>
      </div>
      {entry.note && <p className="text-sm text-ink-2">{entry.note}</p>}

      {saveFailed && <p role="alert">We couldn&apos;t save that word. Try again.</p>}
      <div className="flex flex-wrap items-center gap-2">
        {isSaved ? (
          <Button type="button" variant="outline" disabled>
            <Check aria-hidden /> Saved
          </Button>
        ) : (
          <Button
            type="button"
            variant={isPrimary ? "default" : "outline"}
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
        {/* Audio arrives in Milestone 5 (8.10). */}
        <Button type="button" variant="outline" disabled aria-label={`Play ${entry.lemma} (coming soon)`}>
          <Volume2 aria-hidden /> Play
        </Button>
      </div>
    </div>
  );
}
