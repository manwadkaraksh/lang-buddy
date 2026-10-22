"use client";

import { useCallback, useEffect, useReducer, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { Film, X } from "lucide-react";
import "@/components/learn/learn.css";
import { Button } from "@/components/ui/button";
import { FOCUS_RING } from "@/components/learn/styles";
import type { Cast } from "@/lib/content/course-schema";
import { canContinue, initialPlayerState, playerReducer, stepFraction, type PlayerAction, type PlayerState } from "@/lib/content/player-reducer";
import type { Lesson, Line, Step } from "@/lib/content/schema";
import { cn } from "@/lib/utils";
import { continueLabel, stepHint } from "./player-copy";
import type { PlayerContext } from "./player-types";
import { StepProgress } from "./StepProgress";
import { STEP_COMPONENTS } from "./step-components";
import { DoneStep } from "./steps/DoneStep";

/**
 * Full-screen focus mode for one lesson: a top bar with progress, one step at a time and one filled Continue button.
 * `devTools` adds a step picker for checking converted lessons (used only by /dev/lessons).
 */
export function LessonPlayer({ lesson, cast, devTools = false, initialStep = 0 }: { lesson: Lesson; cast: Cast; devTools?: boolean; initialStep?: number }) {
  const [state, dispatch] = useReducer((s: PlayerState, a: PlayerAction) => playerReducer(s, a, lesson), undefined, () => initialPlayerState(lesson, initialStep));
  const [announcement, setAnnouncement] = useState({ text: "", n: 0 });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  const announce = useCallback((text: string) => setAnnouncement((previous) => ({ text, n: previous.n + 1 })), []);
  const speakerLabel = useCallback(
    (line: Line) =>
      line.who === "extra" ? (line.name ?? "Someone") : line.who === "narrator" ? "Narrator" : (cast.characters.find((c) => c.id === line.who)?.name ?? line.who),
    [cast],
  );

  // On a new step, scroll to the top and move focus to its heading.
  const isFirstStep = useRef(true);
  useEffect(() => {
    if (isFirstStep.current) {
      isFirstStep.current = false;
      return;
    }
    mainRef.current?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [state.stepIndex]);

  // After a quiz answer, focus moves to Continue so the next step is one keypress away.
  const answeredCount = Object.keys(state.answers).length;
  const previousAnswered = useRef(answeredCount);
  useEffect(() => {
    if (answeredCount > previousAnswered.current) continueRef.current?.focus({ preventScroll: true });
    previousAnswered.current = answeredCount;
  }, [answeredCount]);

  const step = lesson.steps[state.stepIndex];
  const isDone = !step;
  const ctx: PlayerContext = { lesson, cast, state, dispatch, headingRef, announce, speakerLabel };
  const Component = step ? (STEP_COMPONENTS[step.type] as ComponentType<{ step: Step; ctx: PlayerContext }>) : null;

  const subStepBack =
    (step?.type === "dialogue" && (state.momentIndex[step.id] ?? 0) > 0) || (step?.type === "quiz" && state.quizIndex > 0);
  const hint = stepHint(lesson, state);

  return (
    <div className="lb-player flex h-dvh flex-col bg-background text-foreground" data-motion={state.motion}>
      <header className="shrink-0 border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 pb-2 pt-3 sm:px-6">
          <Link
            href="/learn"
            aria-label="Close lesson"
            className={cn("grid size-11 shrink-0 place-items-center rounded-full hover:bg-secondary/50", FOCUS_RING)}
          >
            <X size={20} aria-hidden />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">
              Lesson {lesson.number} · {lesson.title}
            </p>
            <p className="truncate text-sm text-ink-2">
              {isDone ? "Done" : `Step ${state.stepIndex + 1} of ${lesson.steps.length} · ${step.title}`}
            </p>
          </div>
          <button
            type="button"
            aria-pressed={state.motion === "off"}
            onClick={() => dispatch({ type: "toggleMotion" })}
            className={cn("inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-semibold text-ink-2 hover:bg-secondary/50", FOCUS_RING)}
          >
            <Film size={16} aria-hidden />
            <span>{state.motion === "off" ? "Animations off" : "Animations on"}</span>
          </button>
        </div>
        <div className="mx-auto w-full max-w-5xl px-4 pb-3 sm:px-6">
          <StepProgress total={lesson.steps.length} current={state.stepIndex} fraction={stepFraction(lesson, state)} />
        </div>
        {devTools && (
          <nav aria-label="Dev step picker" className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-2 px-4 pb-3 sm:px-6">
            <span className="text-label uppercase text-ink-2">Dev: jump to</span>
            {[...lesson.steps.map((s) => s.title), "Done"].map((title, index) => (
              <Button
                key={index}
                type="button"
                size="sm"
                variant={index === state.stepIndex ? "secondary" : "outline"}
                aria-current={index === state.stepIndex ? "step" : undefined}
                onClick={() => dispatch({ type: "goToStep", index })}
              >
                {index + 1}. {title}
              </Button>
            ))}
          </nav>
        )}
      </header>

      <main ref={mainRef} className="relative min-h-0 flex-1 overflow-y-auto">
        <div key={state.stepIndex} className="lb-step mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
          {Component && step ? <Component step={step} ctx={ctx} /> : <DoneStep ctx={ctx} />}
        </div>
      </main>

      {!isDone && (
        <footer className="shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <Button
              type="button"
              variant="ghost"
              className="text-ink-2"
              disabled={state.stepIndex === 0 && !subStepBack}
              onClick={() => dispatch({ type: "back" })}
            >
              Back
            </Button>
            <p className="order-last basis-full text-center text-sm text-ink-2 sm:order-none sm:basis-0 sm:flex-1">{hint}</p>
            <Button
              ref={continueRef}
              type="button"
              size="lg"
              className="ml-auto"
              disabled={!canContinue(lesson, state)}
              onClick={() => dispatch({ type: "continue" })}
            >
              {continueLabel(lesson, state)}
            </Button>
          </div>
        </footer>
      )}

      <div aria-live="polite" className="sr-only">
        <span key={announcement.n}>{announcement.text}</span>
      </div>
    </div>
  );
}
