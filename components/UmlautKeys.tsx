"use client";

import type { RefObject } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const KEYS = ["ä", "ö", "ü", "ß"] as const;

/**
 * A row of ä ö ü ß keys for under a text field, for learners on a keyboard without them (PRD 8.5). A key types its letter at the cursor
 * and gives the cursor back to the field. The field still accepts ae, oe, ue and ss as stand-ins, so this row is a convenience, not a
 * requirement. Real buttons, 44 px each, labelled for screen readers.
 */
export function UmlautKeys({
  inputRef,
  onValue,
  disabled = false,
  className,
}: {
  inputRef: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  /** Called with the field's new text after a key is pressed, so the caller can update its state. */
  onValue: (value: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  function insert(letter: string) {
    const field = inputRef.current;
    if (!field) return;
    field.setRangeText(letter, field.selectionStart ?? field.value.length, field.selectionEnd ?? field.value.length, "end");
    onValue(field.value);
    field.focus();
  }

  return (
    <div role="group" aria-label="German letters" className={cn("flex flex-wrap items-center gap-2", className)}>
      {KEYS.map((letter) => (
        <Button key={letter} type="button" variant="outline" size="icon" lang="de" aria-label={`Insert ${letter}`} disabled={disabled} onClick={() => insert(letter)}>
          {letter}
        </Button>
      ))}
    </div>
  );
}
