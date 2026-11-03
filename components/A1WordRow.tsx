import { BookmarkCheck, ChevronRight, CircleCheck } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import type { A1Row } from "@/lib/vocabulary/browse";

/**
 * One word or phrase of the A1 list. The whole row is the button that opens it. The meaning sits beside the word on
 * wider screens and under it on phones; a saved word carries the same mark as everywhere else.
 */
export function A1WordRow({
  row,
  isSaved,
  isKnown,
  onOpen,
}: {
  row: A1Row;
  isSaved: boolean;
  /** Known from the A1 quiz: a check and the word "Known", never colour alone. */
  isKnown: boolean;
  onOpen: (row: A1Row, button: HTMLButtonElement) => void;
}) {
  return (
    <li className="border-b border-line last:border-b-0">
      <button
        type="button"
        onClick={(event) => onOpen(row, event.currentTarget)}
        className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring max-md:px-3 md:hover:bg-secondary/50"
      >
        <span className="min-w-0 flex-1 leading-snug md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-baseline md:gap-4">
          <span className="block break-words">
            {row.article && <ArticlePill article={row.article} className="mr-2 align-middle" />}
            <span lang="de" className="font-german font-semibold">
              {row.de}
            </span>
            {isSaved && (
              <>
                <BookmarkCheck aria-hidden className="ml-1 inline size-3.5 align-baseline text-ink-2" />
                <span className="sr-only"> (saved)</span>
              </>
            )}
            {row.type === "phrase" && (
              <span className="ml-2 inline-flex rounded-full border border-line px-2 align-middle text-xs font-semibold text-ink-2">Phrase</span>
            )}
            {isKnown && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-brand-wash px-2 align-middle text-xs font-semibold text-brand-ink">
                <CircleCheck aria-hidden className="size-3" /> Known
              </span>
            )}
          </span>
          <span className="mt-0.5 block break-words text-ink-2 md:mt-0">{row.english}</span>
          {row.lesson && <span className="mt-0.5 block text-sm text-ink-2 sm:hidden">{row.lesson}</span>}
        </span>
        {/* Always there from sm up, even when empty, so the meanings line up in one column. */}
        <span className="w-20 shrink-0 text-right text-sm text-ink-2 max-sm:hidden">{row.lesson}</span>
        <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-2" />
      </button>
    </li>
  );
}
