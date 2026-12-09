"use client";

import { useCallback, useEffect, useReducer, useRef, useState, type ComponentType } from "react";
import Link from "next/link";
import { Film, Inbox, X } from "lucide-react";
import { completeLesson, openLessonProgress, saveAnswer, saveStep, saveTasks } from "@/app/learn/actions";
import "@/components/learn/learn.css";
import { AppToaster } from "@/components/AppToaster";
import { FeedbackDialog } from "@/components/FeedbackDialog";
import { Button } from "@/components/ui/button";
import { LessonIdProvider } from "@/components/learn/German";
import { GlossaryProvider } from "@/components/learn/GlossaryText";
import { FOCUS_RING } from "@/components/learn/styles";
import { stopSpeaking } from "@/hooks/use-speak";
import type { Cast } from "@/lib/content/course-schema";
import { resumeStepIndex } from "@/lib/content/course-progress";
import { canContinue, initialPlayerState, playerReducer, stepFraction, type PlayerAction, type PlayerState } from "@/lib/content/player-reducer";
import type { Lesson, Line, Step } from "@/lib/content/schema";
import { cn } from "@/lib/utils";
import { continueLabel } from "./player-copy";
import { WIDE_WIDGETS } from "./explore-widgets";
import type { FollowingLesson } from "@/lib/learn/following-lesson";
import type { LessonNote } from "@/lib/learn/lesson-note";
import type { PlayerContext } from "./player-types";
import { StepProgress } from "./StepProgress";
import { STEP_COMPONENTS } from "./step-components";
import { DoneStep } from "./steps/DoneStep";
import { lessonName } from "@/lib/content/lesson-id";

/**
 * Full-screen focus mode for one lesson: a top bar with progress, one step at a time and one filled Continue button.
 * `devTools` adds a step picker for checking converted lessons (used only by /dev/lessons). `persist` saves the learner's
 * progress (step, answers, task ticks, completion) and resumes where they left off; the lesson page turns it on and the
 * dev pages leave it off.
 */
export function LessonPlayer({ lesson, cast, devTools = false, initialStep = 0, persist = false, following = null, lessonNote = null }: { lesson: Lesson; cast: Cast; devTools?: boolean; initialStep?: number; persist?: boolean; following?: FollowingLesson | null; lessonNote?: LessonNote | null }) {
  const [state, dispatch] = useReducer((s: PlayerState, a: PlayerAction) => playerReducer(s, a, lesson), undefined, () => initialPlayerState(lesson, initialStep));
  const [announcement, setAnnouncement] = useState({ text: "", n: 0 });
  // With `persist`, the saved lesson is fetched first; nothing is saved until it has been.
  const [ready, setReady] = useState(!persist);
  const [bestScore, setBestScore] = useState<number | null>(null);
  const [saveProblem, setSaveProblem] = useState(false);
  const [isFeedbackOpen, setFeedbackOpen] = useState(false);
  const feedbackButton = useRef<HTMLButtonElement>(null);
  const stateRef = useRef(state);
  useEffect(() => {
    stateRef.current = state;
  }, [state]);
  const saveQueue = useRef<Promise<unknown>>(Promise.resolve());
  const savedAnswers = useRef<Set<string>>(new Set());
  const savedTasks = useRef<string>("");
  // Saves run one after another, so a later answer never overwrites an earlier one on the server.
  const track = useCallback((job: () => Promise<{ ok: boolean }>) => {
    saveQueue.current = saveQueue.current.then(job).then(
      (result) => setSaveProblem(!result.ok),
      () => setSaveProblem(true),
    );
  }, []);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const mainRef = useRef<HTMLElement>(null);

  const announce = useCallback((text: string) => setAnnouncement((previous) => ({ text, n: previous.n + 1 })), []);
  const speakerLabel = useCallback(
    (line: Line) =>
      line.who === "extra" ? (line.name ?? "Someone") : line.who === "narrator" ? "Narrator" : (cast.characters.find((c) => c.id === line.who)?.name ?? line.who),
    [cast],
  );

  // Open: load the learner's saved progress and, for a lesson in progress, put it back.
  useEffect(() => {
    if (!persist) return;
    let cancelled = false;
    const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000));
    Promise.race([openLessonProgress(lesson.id), timeout])
      .then((result) => {
        if (cancelled) return;
        if (!result || !result.ok) setSaveProblem(true);
        else if (result.progress) {
          const { progress } = result;
          setBestScore(progress.bestScore);
          if (progress.status === "started") {
            Object.keys(progress.answers).forEach((id) => savedAnswers.current.add(id));
            savedTasks.current = JSON.stringify(progress.tasksDone);
            dispatch({ type: "restore", stepIndex: resumeStepIndex(lesson.steps.map((s) => s.id), progress.resumeStepId), answers: progress.answers, tasksDone: progress.tasksDone });
          }
        }
        setReady(true);
      })
      .catch(() => {
        if (cancelled) return;
        setSaveProblem(true);
        setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [persist, lesson]);

  // A voice never carries on into the next step or after leaving the lesson.
  useEffect(() => stopSpeaking, [state.stepIndex]);

  // Save the step the learner is on.
  useEffect(() => {
    if (!persist || !ready) return;
    const current = lesson.steps[state.stepIndex];
    if (current) track(() => saveStep(lesson.id, current.id));
  }, [persist, ready, lesson, state.stepIndex, track]);

  // Save each new quiz answer once (and forget the ones a retake cleared).
  useEffect(() => {
    if (!persist || !ready) return;
    for (const id of [...savedAnswers.current]) if (!(id in state.answers)) savedAnswers.current.delete(id);
    for (const [questionId, given] of Object.entries(state.answers)) {
      if (savedAnswers.current.has(questionId)) continue;
      savedAnswers.current.add(questionId);
      track(() => saveAnswer(lesson.id, questionId, given));
    }
  }, [persist, ready, lesson, state.answers, track]);

  // On the Done screen: mark the lesson completed (the server works out the score), then save the task ticks as they change.
  const reachedDone = lesson.steps[state.stepIndex] === undefined;
  useEffect(() => {
    if (!persist || !ready || !reachedDone) return;
    const { answers, tasksDone } = stateRef.current;
    savedTasks.current = JSON.stringify(tasksDone);
    track(async () => {
      const result = await completeLesson(lesson.id, { answers, tasksDone });
      if (result.ok) setBestScore(result.bestScore);
      return result;
    });
  }, [persist, ready, reachedDone, lesson, track]);
  useEffect(() => {
    if (!persist || !ready || !reachedDone) return;
    const timer = setTimeout(() => {
      const json = JSON.stringify(state.tasksDone);
      if (json === savedTasks.current) return;
      savedTasks.current = json;
      track(() => saveTasks(lesson.id, state.tasksDone));
    }, 500);
    return () => clearTimeout(timer);
  }, [persist, ready, reachedDone, lesson, state.tasksDone, track]);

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

  // Moving to the next scene or quiz question inside a step also starts at the top (focus is handled by the step itself).
  const currentStep = lesson.steps[state.stepIndex];
  const subIndex = currentStep?.type === "dialogue" ? (state.momentIndex[currentStep.id] ?? 0) : currentStep?.type === "quiz" ? state.quizIndex : 0;
  const previousSubIndex = useRef(subIndex);
  useEffect(() => {
    if (subIndex !== previousSubIndex.current) mainRef.current?.scrollTo({ top: 0 });
    previousSubIndex.current = subIndex;
  }, [subIndex]);

  // After a quiz answer, focus moves to Continue so the next step is one keypress away.
  const answeredCount = Object.keys(state.answers).length;
  const previousAnswered = useRef(answeredCount);
  useEffect(() => {
    if (answeredCount > previousAnswered.current) continueRef.current?.focus({ preventScroll: true });
    previousAnswered.current = answeredCount;
  }, [answeredCount]);

  const step = lesson.steps[state.stepIndex];
  const isDone = !step;
  // The slider and the map sit in two columns, so they get a wider step than a reading column.
  const isWide = step?.type === "explore" && WIDE_WIDGETS.includes(step.body.widget);
  const ctx: PlayerContext = { lesson, cast, state, dispatch, headingRef, announce, speakerLabel, persist, bestScore, following, lessonNote };
  const Component = step ? (STEP_COMPONENTS[step.type] as ComponentType<{ step: Step; ctx: PlayerContext }>) : null;

  const subStepBack =
    (step?.type === "dialogue" && (state.momentIndex[step.id] ?? 0) > 0) || (step?.type === "quiz" && state.quizIndex > 0);

  return (
    <div className="lb-player flex h-dvh flex-col bg-background text-foreground" data-motion={state.motion}>
      {/* Lessons sit outside the app shell, so a signed-in lesson brings its own toast area and feedback entry (PRD 8.14). */}
      {persist && <AppToaster />}
      {persist && isFeedbackOpen && (
        <FeedbackDialog
          lesson={{ label: `${lessonName(lesson)} · ${lesson.title}` }}
          onClose={() => {
            setFeedbackOpen(false);
            setTimeout(() => feedbackButton.current?.focus(), 50);
          }}
        />
      )}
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
              {lessonName(lesson)} · {lesson.title}
            </p>
            <p className="truncate text-sm text-ink-2">
              {isDone ? "Done" : `Step ${state.stepIndex + 1} of ${lesson.steps.length} · ${step.title}`}
            </p>
          </div>
          {persist && (
            <button
              ref={feedbackButton}
              type="button"
              aria-label="Send feedback about this lesson"
              onClick={() => setFeedbackOpen(true)}
              className={cn("grid size-11 shrink-0 place-items-center rounded-full text-ink-2 hover:bg-secondary/50", FOCUS_RING)}
            >
              <Inbox size={18} aria-hidden />
            </button>
          )}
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

      {saveProblem && (
        <p role="status" className="shrink-0 bg-brand-wash px-4 py-2 text-center text-sm text-ink">
          Your progress could not be saved just now. The lesson still works, and we will try again.
        </p>
      )}

      <main ref={mainRef} aria-busy={!ready} className="relative min-h-0 flex-1 overflow-y-auto">
        {!ready ? (
          <p className="mx-auto w-full max-w-3xl px-4 py-8 text-ink-2 sm:px-6">Opening your lesson ...</p>
        ) : (
          <div key={state.stepIndex} className={cn("lb-step mx-auto w-full px-4 py-8 sm:px-6", isWide ? "max-w-5xl" : "max-w-3xl")}>
            {Component && step ? (
              <LessonIdProvider value={lesson.id}>
                <GlossaryProvider key={step.id} step={step}>
                  <Component step={step} ctx={ctx} />
                </GlossaryProvider>
              </LessonIdProvider>
            ) : (
              <DoneStep ctx={ctx} />
            )}
          </div>
        )}
      </main>

      {!isDone && ready && (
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
