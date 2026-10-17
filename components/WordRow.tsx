import { Trash2, Volume2 } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import { SOURCE_LABELS } from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";

/** One saved word in the Wortschatz list. The base form is tappable and opens the usual word card. */
export function WordRow({ word, onDelete }: { word: SavedWord; onDelete: (word: SavedWord) => void }) {
  return (
    <li className="flex items-start gap-2 rounded-lg border bg-surface p-4">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-german text-german break-words">
          {word.article && <ArticlePill article={word.article} className="mr-2 align-middle" />}
          <TappableText text={word.lemma} context={word.example ?? word.lemma} source={word.source} />
        </p>
        {word.plural && (
          <p lang="de" className="font-german text-ink-2">
            <span className="sr-only">Plural: </span>
            <ArticlePill article="die" className="mr-2" />
            {word.plural}
          </p>
        )}
        <p>{word.english}</p>
        <p className="text-label uppercase text-ink-2">
          <span className="sr-only">Saved from: </span>
          {SOURCE_LABELS[word.source]}
        </p>
      </div>
      <div className="flex shrink-0">
        {/* Audio arrives in Milestone 5 (8.10). */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled
          aria-label={`Play ${word.lemma} (coming soon)`}
        >
          <Volume2 aria-hidden />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => onDelete(word)}
          aria-label={`Delete ${word.lemma} from Collection`}
        >
          <Trash2 aria-hidden />
        </Button>
      </div>
    </li>
  );
}
