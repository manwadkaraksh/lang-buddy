"use client";

import { useState } from "react";
import { German } from "@/components/learn/German";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import { StepHeader } from "../StepHeader";
import { stepHint } from "../player-copy";
import type { StepProps } from "../player-types";

/** Flip cards: the German on the front, "use it with" on the back. */
export function FlipCardsStep({ step, ctx }: StepProps<"flipCards">) {
  const { dispatch, announce } = ctx;
  const [flipped, setFlipped] = useState<string[]>([]);

  function toggle(cardId: string, de: string, back: string) {
    const isFlipped = flipped.includes(cardId);
    setFlipped(isFlipped ? flipped.filter((id) => id !== cardId) : [...flipped, cardId]);
    if (!isFlipped) {
      dispatch({ type: "explore", stepId: step.id, itemId: cardId });
      announce(`${de}: ${back}`);
    }
  }

  return (
    <div className="space-y-6">
      <StepHeader eyebrow="Practice" title={step.title} headingRef={ctx.headingRef} hint={stepHint(ctx.lesson, step)}>
        <p className="text-ink-2">{step.prompt}</p>
      </StepHeader>

      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {step.cards.map((card) => {
          const isFlipped = flipped.includes(card.id);
          return (
            <li key={card.id}>
              <button
                type="button"
                data-flipped={isFlipped}
                aria-label={isFlipped ? `${card.de}. Use it with: ${card.back}. Tap to flip back.` : `${card.de}. Tap to see who it is for.`}
                onClick={() => toggle(card.id, card.de, card.back)}
                className={`lb-flip block w-full rounded-lg text-left ${FOCUS_RING}`}
              >
                <span className="lb-flip-inner min-h-32">
                  <span aria-hidden className="flex flex-col items-center justify-center gap-2 rounded-lg border border-line bg-surface p-4 text-center">
                    <German className="text-title">{card.de}</German>
                    <span className="text-sm text-ink-2">Tap to flip</span>
                  </span>
                  <span aria-hidden className="lb-flip-back flex flex-col items-center justify-center gap-2 rounded-lg border border-brand bg-brand-wash p-4 text-center">
                    <span className={LABEL}>Use it with</span>
                    <span className="font-semibold">{card.back}</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
