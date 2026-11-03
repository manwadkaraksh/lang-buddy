"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

/**
 * The A to Z strip of the A1 word list: one letter at a time, like turning to a page of a printed dictionary.
 * It wraps on wider screens and scrolls sideways in its own row on phones, keeping the chosen letter in view.
 */
export function A1LetterStrip({
  letters,
  selected,
  onSelect,
}: {
  letters: string[];
  /** Null while searching, when every letter is shown. */
  selected: string | null;
  onSelect: (letter: string) => void;
}) {
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    if (!selected) return;
    listRef.current?.querySelector<HTMLElement>(`[data-letter="${selected}"]`)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selected]);

  return (
    <nav aria-label="Letters">
      <ul ref={listRef} className="-mx-1 flex gap-1 overflow-x-auto px-1 py-1 md:flex-wrap md:overflow-visible">
        {letters.map((letter) => {
          const isSelected = letter === selected;
          return (
            <li key={letter} className="shrink-0">
              <button
                type="button"
                data-letter={letter}
                aria-pressed={isSelected}
                aria-label={`Letter ${letter}`}
                onClick={() => onSelect(letter)}
                className={cn(
                  "grid size-11 place-items-center rounded-full text-base transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
                  isSelected ? "bg-brand-wash font-extrabold text-brand-ink" : "font-semibold text-ink md:hover:bg-secondary/50",
                )}
              >
                {letter}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
