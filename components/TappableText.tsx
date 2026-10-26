"use client";

import { BookmarkCheck } from "lucide-react";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { useWordCard } from "@/components/WordCardHost";
import { cn } from "@/lib/utils";
import { MAX_CONTEXT_CHARS } from "@/lib/words/config";
import { sentenceAround, tokenize } from "@/lib/words/tokenize";

/**
 * German text where every word is a real button that opens the word card.
 * Saved words get a small mark and are announced as saved.
 * `context` is the longer text the words came from, used to find the sentence for the lookup.
 * `source` is where the text is shown, so a saved word is filed under the right category.
 * `emphasis` is a word (or words) to set in bold, such as the word a dictionary example is about.
 * `lessonId` is set inside a lesson, so a word saved from the card is tagged with that lesson and its module.
 * `skipGlossesAndFragments` leaves words in parentheses (English glosses) and words after a hyphen (endings like "-ung") plain.
 * `showSavedMark` is turned off where every word is saved already (the Words page), so the mark would say nothing.
 */
export function TappableText({
  text,
  context = text,
  source = "chat",
  emphasis = null,
  lessonId,
  skipGlossesAndFragments = false,
  showSavedMark = true,
}: {
  text: string;
  context?: string;
  source?: "chat" | "lesson" | "dictionary" | "translator";
  emphasis?: string | null;
  lessonId?: string;
  skipGlossesAndFragments?: boolean;
  showSavedMark?: boolean;
}) {
  const openWord = useWordCard();
  const saved = useSavedWords();
  const emphasised = new Set((emphasis ?? "").toLowerCase().split(/\s+/).filter(Boolean));
  const tokens = tokenize(text);
  // Lesson tables mix German with English glosses "(people doing a job)" and ending fragments "-ung": neither is a word to look up.
  const isSkipped = tokens.map((token, index) => {
    if (!token.isWord || !skipGlossesAndFragments) return false;
    const before = tokens.slice(0, index).map((t) => t.text).join("");
    const isInParentheses = (before.match(/\(/g)?.length ?? 0) > (before.match(/\)/g)?.length ?? 0);
    return isInParentheses || tokens[index - 1]?.text.endsWith("-") === true;
  });

  return (
    <span lang="de" className="font-german">
      {tokens.map((token, index) => {
        if (!token.isWord || isSkipped[index]) return token.text;
        const isSaved = showSavedMark && saved.isSaved(token.text);
        return (
          <button
            key={index}
            type="button"
            onClick={(event) =>
              openWord({
                word: token.text,
                sentence: sentenceAround(context, token.text, MAX_CONTEXT_CHARS),
                trigger: event.currentTarget,
                source,
                lessonId,
              })
            }
            // Generous vertical padding gives a bigger tap area than the line of text itself. Browsers lay a
            // <button> out as inline-block, so the matching negative margin keeps the padding from stretching the line.
            className={cn(
              "-mx-0.5 -my-2 inline cursor-pointer rounded-sm px-0.5 py-2 align-baseline underline decoration-dotted decoration-ink-2 underline-offset-4 hover:bg-brand-wash focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
              isSaved && "font-semibold decoration-solid",
              emphasised.has(token.text.toLowerCase()) && "font-extrabold",
            )}
          >
            {token.text}
            {isSaved && (
              <>
                <BookmarkCheck aria-hidden className="ml-0.5 inline size-3 align-baseline" />
                <span className="sr-only"> (saved)</span>
              </>
            )}
          </button>
        );
      })}
    </span>
  );
}
