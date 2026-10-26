"use client";

import { createContext, useContext } from "react";
import { useOptionalSavedWords } from "@/components/SavedWordsProvider";
import { TappableText } from "@/components/TappableText";
import { useOptionalWordCard } from "@/components/WordCardHost";
import { cn } from "@/lib/utils";

const LessonIdContext = createContext<string | null>(null);

/** Tells the German inside a lesson which lesson it is in, so a word saved from its card is tagged with that lesson. */
export const LessonIdProvider = LessonIdContext.Provider;

/**
 * German text in a lesson: sets lang="de" so screen readers switch voice.
 * With `tappable`, every word opens the word card. That needs plain text, a signed-in lesson (the dev pages have no
 * word card) and no button around it, so anywhere else it stays plain. `context` is the whole line, for the lookup.
 */
export function German({ children, className, tappable = false, context }: { children: React.ReactNode; className?: string; tappable?: boolean; context?: string }) {
  const lessonId = useContext(LessonIdContext);
  const wordCard = useOptionalWordCard();
  const savedWords = useOptionalSavedWords();
  if (tappable && wordCard && savedWords && lessonId && typeof children === "string") {
    return (
      <span className={className}>
        <TappableText text={children} context={context ?? children} source="lesson" lessonId={lessonId} skipGlossesAndFragments />
      </span>
    );
  }
  return (
    <span lang="de" className={cn("font-german", className)}>
      {children}
    </span>
  );
}
