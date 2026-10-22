"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { Avatar } from "@/components/learn/Avatar";
import { German } from "@/components/learn/German";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import { cn } from "@/lib/utils";
import { StepHeader } from "../StepHeader";
import type { StepProps } from "../player-types";

/** Meet the five characters: tap each one for who they are, how they talk and a sample line. Never gated. */
export function CastStep({ step, ctx }: StepProps<"cast">) {
  const { cast, state, dispatch } = ctx;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const met = state.explored[step.id] ?? [];
  const selected = cast.characters.find((c) => c.id === selectedId);

  return (
    <div className="space-y-6">
      <StepHeader eyebrow="Before we start" title={step.title} headingRef={ctx.headingRef}>
        <p className="text-ink-2">
          Every lesson follows Maya, who has just moved to Berlin for a new job. You&rsquo;ll meet these people again and again. Tap
          someone to say hello.
        </p>
      </StepHeader>

      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cast.characters.map((character) => {
          const isSelected = character.id === selectedId;
          const isMet = met.includes(character.id);
          return (
            <li key={character.id}>
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  setSelectedId(character.id);
                  dispatch({ type: "explore", stepId: step.id, itemId: character.id });
                }}
                className={cn(
                  "relative flex min-h-11 w-full flex-col items-center gap-2 rounded-lg border bg-surface px-3 py-4 text-center transition-colors duration-200 ease-out motion-reduce:transition-none",
                  FOCUS_RING,
                  isSelected ? "border-brand bg-brand-wash shadow-[inset_0_0_0_1px_hsl(var(--brand))]" : "border-line hover:bg-secondary/50",
                )}
              >
                {isMet && (
                  <span className="absolute right-3 top-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-ink">
                    <Check size={12} aria-hidden /> Met
                  </span>
                )}
                <Avatar who={character.id} mood={isMet ? "happy" : "neutral"} size={64} decorative />
                <span className="font-extrabold">{character.name}</span>
                <span className="text-sm text-ink-2">{character.role}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <section aria-label="About this character" className="rounded-lg border border-line bg-surface p-5">
        {selected ? (
          <div key={selected.id} className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Avatar who={selected.id} mood={selected.sample.mood} size={96} />
            <div className="min-w-0 flex-1 space-y-4">
              <div className="lb-reply inline-block max-w-full rounded-md bg-brand-wash px-4 py-3">
                <German className="text-german">{selected.sample.de}</German>
                <p className="text-sm text-ink-2">{selected.sample.en}</p>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <p className={LABEL}>Who they are</p>
                  <p>{selected.bio}</p>
                </div>
                <div className="space-y-1">
                  <p className={LABEL}>How they talk</p>
                  <p>{selected.howTheyTalk}</p>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-ink-2">Tap a character to meet them.</p>
        )}
      </section>

      <p className="text-sm text-ink-2">
        You&rsquo;ve met {met.length} of {cast.characters.length}. You can always meet the rest later.
      </p>
    </div>
  );
}
