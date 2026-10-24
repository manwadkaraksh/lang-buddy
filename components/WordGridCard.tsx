import { Trash2, Volume2 } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import { wordSourceLabel } from "@/lib/words/list";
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
      {/*
        The footer never wraps, so every card has the same shape: from tablet width the type and the source sit on two short
        lines beside the two buttons (a long pair such as PREPOSITION · TRANSLATE no longer pushes the buttons down); on a
        phone the same two lines sit above the buttons, which are at the right.
      */}
      <div className="mt-auto flex flex-col pt-3 md:flex-row md:items-center md:justify-between md:gap-2">
        <p className="min-w-0 text-label uppercase leading-snug text-ink-2">
          <span className="block truncate">
            <span className="sr-only">Word type: </span>
            {word.partOfSpeech}
          </span>
          {/* The type is a bold label; where the word came from is plain text below it. Italics are avoided: the font has none, so the browser would slant the letters and make them blurry. */}
          <span className="block truncate text-xs font-normal normal-case tracking-normal">
            <span className="sr-only">Saved from: </span>
            {wordSourceLabel(word)}
          </span>
        </p>
        <div className="-mr-2 flex shrink-0 self-end md:self-auto">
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
