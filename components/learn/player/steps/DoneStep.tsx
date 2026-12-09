"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { saveLessonWords } from "@/app/learn/actions";
import { Avatar } from "@/components/learn/Avatar";
import { German } from "@/components/learn/German";
import { LABEL } from "@/components/learn/styles";
import { Button, buttonVariants } from "@/components/ui/button";
import { lessonSpeakers } from "@/lib/content/lesson-speakers";
import { allQuestions } from "@/lib/content/player-reducer";
import { isCorrect } from "@/lib/content/check-answer";
import { scoreMessage } from "@/lib/content/score-tone";
import { lessonWordRows } from "@/lib/learn/lesson-words";
import { cn } from "@/lib/utils";
import type { PlayerContext } from "../player-types";
import { lessonName } from "@/lib/content/lesson-id";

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
  const { lesson, cast, state, dispatch, headingRef, persist, bestScore, following, lessonNote } = ctx;
  const [words, setWords] = useState<{ status: "idle" | "saving" | "saved" | "error"; added: number; alreadySaved: number }>({ status: "idle", added: 0, alreadySaved: 0 });
  const wordCount = lessonWordRows(lesson).length;
  const saveWords = async () => {
    setWords({ status: "saving", added: 0, alreadySaved: 0 });
    const result = await saveLessonWords(lesson.id);
    setWords(result.ok ? { status: "saved", added: result.added, alreadySaved: result.alreadySaved } : { status: "error", added: 0, alreadySaved: 0 });
  };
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
        <p className={LABEL}>{lessonName(lesson)} complete</p>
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
          {persist && bestScore !== null && bestScore > score && <p className="text-sm text-ink-2">Your best so far: {bestScore} of {questions.length}.</p>}
          <p className="text-ink-2">{band.text}</p>
          <div className="flex flex-wrap gap-3 pt-1">
            {revisit >= 0 && (
              <Button type="button" variant="outline" onClick={() => dispatch({ type: "goToStep", index: revisit })}>
                Revisit: {lesson.steps[revisit].title}
              </Button>
            )}
            <Button type="button" variant="outline" onClick={() => dispatch({ type: "retakeQuiz" })}>
              Retake the quiz
            </Button>
          </div>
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

      {persist && wordCount > 0 && (
        <section className="space-y-3 rounded-lg border border-line bg-surface p-5">
          <p className={LABEL}>Words from this lesson</p>
          <p className="text-ink-2">
            Keep the {wordCount} words and phrases from this lesson in your Collection, so you can practice them later.
          </p>
          <Button type="button" variant="outline" disabled={words.status === "saving" || words.status === "saved"} onClick={saveWords}>
            {words.status === "saving" ? "Saving ..." : words.status === "saved" ? "Saved" : "Save these words"}
          </Button>
          <p aria-live="polite" className="text-sm text-ink-2">
            {words.status === "saved" &&
              (words.added > 0
                ? `Saved ${words.added} new ${words.added === 1 ? "word" : "words"}${words.alreadySaved > 0 ? `, and ${words.alreadySaved} ${words.alreadySaved === 1 ? "was" : "were"} already in your Collection` : ""}.`
                : "All of these words were already in your Collection.")}
            {words.status === "error" && "The words could not be saved just now. Please try again."}
          </p>
        </section>
      )}

      {persist && lessonNote && (
        <section className="space-y-2 rounded-lg border border-line bg-surface p-5">
          <p className={LABEL}>This lesson&apos;s note</p>
          <p className="font-bold">{lessonNote.title}</p>
          <p className="text-ink-2">{lessonNote.rule}</p>
          <Link href={`/collection?view=notes&open=${lesson.id}`} className={buttonVariants({ variant: "outline" })}>
            Read the note
          </Link>
        </section>
      )}

      {lesson.story.teaser && (
        <section className="space-y-1 rounded-md bg-brand-wash p-4">
          <p className={LABEL}>Next time</p>
          <p>{lesson.story.teaser}</p>
        </section>
      )}

      {following?.finishedModule && (
        <section className="space-y-1 rounded-md bg-brand-wash p-4">
          <p className={LABEL}>Module checkpoint</p>
          <p className="font-semibold">You have finished every lesson in {following.finishedModule.title}.</p>
          <p>{following.finishedModule.task}</p>
        </section>
      )}
      {following && !following.next && <p className="rounded-md bg-brand-wash p-4 font-semibold">That was the last lesson of the A1 course. Well done!</p>}
      <div className="space-y-3 sm:text-center">
        {following?.next && (
          <p className="text-ink-2">
            {following.next.startsModule ? `Next module: ${following.next.startsModule}. ` : ""}Up next: Lesson {following.next.number}, <German>{following.next.title}</German>
          </p>
        )}
        <div className="flex flex-wrap gap-3 sm:justify-center">
          {following?.next && (
            <Link href={`/learn/${following.next.id}`} className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}>
              {following.next.startsModule ? "Start next module" : "Next lesson"}
              <ArrowRight aria-hidden />
            </Link>
          )}
          <Link href="/learn" className={cn(buttonVariants({ size: "lg", variant: following?.next ? "outline" : "default" }), "w-full sm:w-auto")}>
            Back to course
          </Link>
          <Button type="button" variant="outline" size="lg" className="w-full sm:w-auto" onClick={() => dispatch({ type: "replayScene" })}>
            Replay the scene
          </Button>
        </div>
      </div>
    </div>
  );
}
