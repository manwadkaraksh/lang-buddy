"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { getA1Entry } from "@/app/(app)/practice/a1/actions";
import { ArticlePill } from "@/components/ArticlePill";
import { ListenButton } from "@/components/ListenButton";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { Button } from "@/components/ui/button";
import { useSaveWord } from "@/hooks/use-save-word";
import type { A1About } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/**
 * What an A1 quiz question was about, so the learner always sees the meaning (PRD 8.8): the word with its article,
 * its English and one example with its English. Shown in the answer panel (`full`, with Listen) and in the results
 * (`compact`, with Save to Collection for a word that was missed).
 */
export function A1WordAnswer({ about, look = "full", canSave = false }: { about: A1About; look?: "full" | "compact"; canSave?: boolean }) {
  const saved = useSavedWords();
  const { save, isSaving, saveFailed } = useSaveWord();
  const [isLoadFailed, setIsLoadFailed] = useState(false);
  const isSaved = !!about.lemma && saved.isSaved(about.lemma);

  async function saveToCollection() {
    setIsLoadFailed(false);
    const result = await getA1Entry(about.itemId);
    if (!result.ok) {
      setIsLoadFailed(true);
      return;
    }
    await save({ entry: result.entry, german: result.entry.lemma, source: "dictionary" });
  }

  return (
    <div className={cn("space-y-2", look === "full" && "rounded-md bg-secondary/60 p-3")}>
      {look === "full" && <p className={LABEL}>The word</p>}
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <p className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
          {about.article && <ArticlePill article={about.article} />}
          <span lang="de" className="font-german text-german font-semibold break-words">
            {about.german}
          </span>
          <span className="text-ink-2">{about.english}</span>
        </p>
        {look === "full" && <ListenButton request={{ text: about.german }} label={about.german} className="ml-auto" />}
      </div>
      {about.example && (
        <div className="text-sm">
          <p lang="de">{about.example.german}</p>
          <p className="text-ink-2">{about.example.english}</p>
        </div>
      )}
      {canSave && about.lemma && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {isSaved ? (
            <Button type="button" variant="outline" size="sm" disabled>
              <Check aria-hidden /> Saved
            </Button>
          ) : (
            <Button type="button" variant="outline" size="sm" onClick={() => void saveToCollection()} disabled={isSaving}>
              {isSaving ? (
                "Saving…"
              ) : (
                <>
                  Save to Collection<span className="sr-only"> ({about.german})</span>
                </>
              )}
            </Button>
          )}
          {(saveFailed || isLoadFailed) && <p role="alert">We couldn&apos;t save that word. Try again.</p>}
        </div>
      )}
    </div>
  );
}
