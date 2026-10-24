import { Trash2 } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import { SOURCE_LABELS, wordLessonTag } from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";

/** One saved word as a compact row (the list view): article and word, the meaning, where it came from, remove. */
export function WordListRow({ word, onDelete }: { word: SavedWord; onDelete: (word: SavedWord) => void }) {
  return (
    <li className="flex min-h-14 items-center gap-3 border-b border-line px-4 last:border-b-0 max-md:px-3">
      <p className="min-w-0 flex-1 break-words leading-snug">
        <span className="font-german font-semibold">
          {word.article && <ArticlePill article={word.article} className="mr-2 align-middle" />}
          <TappableText text={word.lemma} context={word.example ?? word.lemma} source={word.source} showSavedMark={false} />
        </span>
        <span className="text-ink-2"> · {word.english}</span>
      </p>
      <p className="shrink-0 text-right text-xs text-ink-2 max-sm:hidden">
        <span className="sr-only">Saved from: </span>
        {wordLessonTag(word) ?? SOURCE_LABELS[word.source]}
      </p>
      <Button type="button" variant="ghost" size="icon" className="-mr-2 shrink-0" onClick={() => onDelete(word)} aria-label={`Remove ${word.lemma}`}>
        <Trash2 aria-hidden />
      </Button>
    </li>
  );
}
