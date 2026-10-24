import { Trash2 } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import { wordLessonTag, wordSourceLabel } from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";

/** One saved word as a compact row (the list view): article and word, the meaning, where it came from, remove. */
export function WordListRow({ word, onDelete }: { word: SavedWord; onDelete: (word: SavedWord) => void }) {
  return (
    <li className="flex min-h-14 items-center gap-3 border-b border-line px-4 last:border-b-0 max-md:px-3">
      <div className="min-w-0 flex-1 py-2.5 leading-snug">
        <p className="break-words">
          <span className="font-german font-semibold">
            {word.article && <ArticlePill article={word.article} className="mr-2 align-middle" />}
            <TappableText text={word.lemma} context={word.example ?? word.lemma} source={word.source} showSavedMark={false} />
          </span>
          <span className="text-ink-2"> · {word.english}</span>
        </p>
        {/* On a phone there is no room beside the word, so the type and the source go under it, with some space above. */}
        <p className="mt-1.5 truncate text-label uppercase text-ink-2 md:hidden">
          <span className="sr-only">Word type: </span>
          {word.partOfSpeech}
          <span className="text-xs font-normal normal-case tracking-normal">
            {" · "}
            <span className="sr-only">Saved from: </span>
            {wordLessonTag(word) ?? wordSourceLabel(word)}
          </span>
        </p>
      </div>
      {/* From tablet width the type and the source have their own column before Remove, so the rows line up and the word has room: the type in bold, where it came from in plain text (the lesson tag for a lesson word). */}
      <p className="hidden w-40 shrink-0 text-label uppercase leading-snug text-ink-2 md:block">
        <span className="block truncate">
          <span className="sr-only">Word type: </span>
          {word.partOfSpeech}
        </span>
        <span className="block truncate text-xs font-normal normal-case tracking-normal">
          <span className="sr-only">Saved from: </span>
          {wordLessonTag(word) ?? wordSourceLabel(word)}
        </span>
      </p>
      <Button type="button" variant="ghost" size="icon" className="-mr-2 shrink-0" onClick={() => onDelete(word)} aria-label={`Remove ${word.lemma}`}>
        <Trash2 aria-hidden />
      </Button>
    </li>
  );
}
