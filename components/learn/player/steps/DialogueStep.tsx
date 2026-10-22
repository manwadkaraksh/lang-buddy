"use client";

import { useEffect, useRef } from "react";
import { Check } from "lucide-react";
import { AvatarPlaceholder } from "@/components/learn/AvatarPlaceholder";
import { Bubble } from "@/components/learn/Bubble";
import { German } from "@/components/learn/German";
import { FOCUS_RING } from "@/components/learn/styles";
import { cn } from "@/lib/utils";
import { StepHeader } from "../StepHeader";
import type { StepProps } from "../player-types";

/** The story scene: moment tabs, chat bubbles that pop in one after another, and the phrases collected so far. */
export function DialogueStep({ step, ctx }: StepProps<"dialogue">) {
  const { lesson, state, dispatch, speakerName } = ctx;
  const index = Math.min(state.momentIndex[step.id] ?? 0, step.moments.length - 1);
  const moment = step.moments[index];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Opening a moment counts as hearing it, which collects its phrases.
  useEffect(() => {
    dispatch({ type: "explore", stepId: step.id, itemId: moment.id });
  }, [dispatch, step.id, moment.id]);

  const seen = state.explored[step.id] ?? [];
  const collected = new Set(step.moments.filter((m) => seen.includes(m.id)).flatMap((m) => m.collects));
  const chipIds = [...new Set(step.moments.flatMap((m) => m.collects))];
  const speakers = [...new Set(moment.lines.map((line) => line.who))].filter((who) => who !== "narrator");
  const isLast = index === step.moments.length - 1;

  function selectMoment(next: number) {
    dispatch({ type: "setMoment", stepId: step.id, index: next });
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="space-y-6">
      <StepHeader eyebrow="Scene" title={step.title} headingRef={ctx.headingRef}>
        <p className="text-ink-2">Goal: {lesson.goal}</p>
      </StepHeader>

      <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold">
        <input
          type="checkbox"
          checked={state.showEnglish}
          onChange={() => dispatch({ type: "toggleEnglish" })}
          className="size-5 accent-brand"
        />
        Show English
      </label>

      <div role="tablist" aria-label="Moments of the scene" className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-secondary p-1">
        {step.moments.map((m, i) => (
          <button
            key={m.id}
            ref={(element) => {
              tabRefs.current[i] = element;
            }}
            type="button"
            role="tab"
            id={`${step.id}-tab-${i}`}
            aria-selected={i === index}
            aria-controls={`${step.id}-panel`}
            tabIndex={i === index ? 0 : -1}
            onClick={() => dispatch({ type: "setMoment", stepId: step.id, index: i })}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") selectMoment((i + 1) % step.moments.length);
              else if (event.key === "ArrowLeft") selectMoment((i - 1 + step.moments.length) % step.moments.length);
            }}
            className={cn(
              "min-h-11 rounded-full px-2 py-2 text-sm transition-colors duration-200 motion-reduce:transition-none",
              FOCUS_RING,
              i === index ? "bg-surface font-extrabold shadow-sm" : "font-semibold text-ink-2 hover:bg-surface/50",
            )}
          >
            {m.place.split(" · ")[0]}
          </button>
        ))}
      </div>

      <div
        key={moment.id}
        role="tabpanel"
        id={`${step.id}-panel`}
        aria-labelledby={`${step.id}-tab-${index}`}
        className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
      >
        {/* Backdrop slot: the SVG scene for moment.scene and moment.time replaces this panel in the visuals session. */}
        <div data-scene={moment.scene} data-time={moment.time} className="space-y-4 rounded-lg border border-line bg-secondary/50 p-4">
          <p className="w-fit rounded-full border border-line bg-surface px-3 py-1 text-sm font-semibold">{moment.place}</p>
          <ul className="flex flex-wrap justify-center gap-4 py-2">
            {speakers.map((who) => (
              <li key={who} className="flex flex-col items-center gap-1">
                <AvatarPlaceholder name={speakerName(who)} size={56} />
                <span className="text-sm font-semibold">{speakerName(who)}</span>
              </li>
            ))}
          </ul>
        </div>

        <ol className="space-y-4">
          {moment.lines.map((line, i) => (
            <Bubble
              key={line.id}
              line={line}
              speaker={speakerName(line.who)}
              side={line.who === "maya" ? "right" : "left"}
              showEnglish={state.showEnglish}
              className="lb-bubble"
              style={{ "--i": i } as React.CSSProperties}
            />
          ))}
        </ol>
      </div>

      {isLast && step.caption && <p className="rounded-md bg-brand-wash p-4 font-semibold">{step.caption}</p>}

      {chipIds.length > 0 && (
        <section aria-label="Phrases collected" className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-4">
          <p className="mr-2 text-sm font-bold">Phrases collected</p>
          {chipIds.map((wordId) => {
            const word = lesson.words.find((w) => w.id === wordId);
            const isCollected = collected.has(wordId);
            return isCollected ? (
              <span key={wordId} className="inline-flex min-h-8 items-center gap-1 rounded-full bg-brand-wash px-3 text-sm font-semibold text-brand-ink">
                <Check size={14} aria-hidden />
                <German>{word?.de ?? wordId}</German>
              </span>
            ) : (
              <span key={wordId} className="inline-flex min-h-8 items-center rounded-full border border-dashed border-line px-3 text-sm text-ink-2">
                <span aria-hidden>? ? ?</span>
                <span className="sr-only">Not collected yet</span>
              </span>
            );
          })}
        </section>
      )}
    </div>
  );
}
