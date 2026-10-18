import { Trash2, Volume2 } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import { SOURCE_LABELS } from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";

/** One saved word as a card in the Words grid. The base form is tappable and opens the usual word card. */
export function WordGridCard({ word, onDelete }: { word: SavedWord; onDelete: (word: SavedWord) => void }) {
  return (
    <li className="flex flex-col gap-1 rounded-lg border bg-surface p-4 pb-2 max-md:p-3 max-md:pb-1">
      <p className="font-german text-german break-words">
        {word.article && <ArticlePill article={word.article} className="mr-2 align-middle" />}
        <TappableText text={word.lemma} context={word.example ?? word.lemma} source={word.source} showSavedMark={false} />
      </p>
      <p className="break-words text-ink-2">{word.english}</p>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-2 pt-3">
        <p className="text-label uppercase text-ink-2">
          <span className="sr-only">Word type: </span>
          {word.partOfSpeech}
          <span className="max-md:hidden">
            {" · "}
            <span className="sr-only">Saved from: </span>
            {SOURCE_LABELS[word.source]}
          </span>
        </p>
        <div className="-mr-2 ml-auto flex">
          {/* Audio arrives in Milestone 5 (8.10). */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled
            aria-label={`Listen to ${word.lemma} (coming soon)`}
          >
            <Volume2 aria-hidden />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => onDelete(word)}
            aria-label={`Remove ${word.lemma}`}
          >
            <Trash2 aria-hidden />
          </Button>
        </div>
      </div>
    </li>
  );
}
