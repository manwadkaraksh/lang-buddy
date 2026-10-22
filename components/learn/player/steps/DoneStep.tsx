"use client";

import Link from "next/link";
import { Avatar } from "@/components/learn/Avatar";
import { German } from "@/components/learn/German";
import { LABEL } from "@/components/learn/styles";
import { Button, buttonVariants } from "@/components/ui/button";
import { lessonSpeakers } from "@/lib/content/lesson-speakers";
import { allQuestions } from "@/lib/content/player-reducer";
import { isCorrect } from "@/lib/content/check-answer";
import { scoreMessage } from "@/lib/content/score-tone";
import { cn } from "@/lib/utils";
import type { PlayerContext } from "../player-types";

// Confetti in brand and neutral colours only: red, blue and article green keep their one job elsewhere.
const CONFETTI_COLOURS = ["bg-brand", "bg-brand-ink", "bg-ink-2", "bg-sticky-tag-bg"];
const PIECES = Array.from({ length: 16 }, (_, i) => ({
  left: `${(i * 37 + 8) % 96}%`,
  delay: `${(i % 6) * 0.12}s`,
  drift: `${((i * 53) % 90) - 45}px`,
  turn: `${180 + ((i * 71) % 360)}deg`,
  colour: CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
}));

/** The Done screen after the last step: score, what to revisit, the real-world task and what comes next. */
export function DoneStep({ ctx }: { ctx: PlayerContext }) {
  const { lesson, cast, state, dispatch, headingRef } = ctx;
  const questions = allQuestions(lesson);
  const score = questions.filter((q) => state.answers[q.id] && isCorrect(q, state.answers[q.id])).length;
  const band = [...lesson.scoreBands].sort((a, b) => b.min - a.min).find((b) => score >= b.min) ?? lesson.scoreBands[0];
  const revisit = band.revisit ? lesson.steps.findIndex((s) => s.id === band.revisit) : -1;
  const tone = scoreMessage(score, questions.length);
  const todaysCast = lessonSpeakers(lesson).flatMap((who) => cast.characters.find((c) => c.id === who) ?? []);

  return (
    <div className="relative space-y-8">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 -top-8 h-64 overflow-hidden">
        {PIECES.map((piece, i) => (
          <span
            key={i}
            className={cn("lb-confetti absolute top-0 h-3 w-2 rounded-sm", piece.colour)}
            style={{ left: piece.left, "--delay": piece.delay, "--drift": piece.drift, "--turn": piece.turn } as React.CSSProperties}
          />
        ))}
      </div>

      <header className="space-y-2 text-center">
        <p className={LABEL}>Lesson {lesson.number} complete</p>
        <h1 ref={headingRef} tabIndex={-1} className="text-title-lg outline-none">
          <German>{tone.heading}</German>
        </h1>
        <ul className="flex justify-center gap-2 pt-2" aria-label="In this lesson">
          {todaysCast.map((character, i) => (
            <li key={character.id} className="lb-rise" style={{ "--i": i } as React.CSSProperties}>
              <Avatar who={character.id} mood="happy" size={48} />
            </li>
          ))}
        </ul>
      </header>

      {questions.length > 0 && (
        <section className="space-y-3 rounded-lg border border-line bg-surface p-5">
          <p className="text-title">
            You got {score} of {questions.length}
          </p>
          <p className="font-semibold">{tone.message}</p>
          <p className="text-ink-2">{band.text}</p>
          {revisit >= 0 && (
            <Button type="button" variant="outline" onClick={() => dispatch({ type: "goToStep", index: revisit })}>
              Revisit: {lesson.steps[revisit].title}
            </Button>
          )}
        </section>
      )}

      <section className="space-y-3 rounded-lg border border-line bg-surface p-5">
        <p className={LABEL}>Your real-world task</p>
        <p className="font-semibold">{lesson.task.text}</p>
        <ul className="space-y-1">
          {lesson.task.checklist.map((item, i) => (
            <li key={item}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input type="checkbox" checked={state.tasksDone[i] ?? false} onChange={() => dispatch({ type: "toggleTask", index: i })} className="size-5 accent-brand" />
                {item}
              </label>
            </li>
          ))}
        </ul>
      </section>

      {lesson.story.teaser && (
        <section className="space-y-1 rounded-md bg-brand-wash p-4">
          <p className={LABEL}>Next time</p>
          <p>{lesson.story.teaser}</p>
        </section>
      )}

      <div className="flex flex-wrap gap-3">
        <Link href="/learn" className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
          Back to course
        </Link>
        <Button type="button" variant="outline" size="lg" onClick={() => dispatch({ type: "retakeQuiz" })}>
          Retake the quiz
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={() => dispatch({ type: "replayScene" })}>
          Replay the scene
        </Button>
      </div>
    </div>
  );
}
