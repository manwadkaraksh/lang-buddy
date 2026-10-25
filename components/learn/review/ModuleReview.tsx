"use client";

import "@/components/learn/learn.css";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import { recordReview } from "@/app/learn/review/actions";
import { German } from "@/components/learn/German";
import { StepProgress } from "@/components/learn/player/StepProgress";
import { QuestionBlock } from "@/components/learn/player/steps/QuizStep";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import { Button } from "@/components/ui/button";
import { isCorrect, type Given } from "@/lib/content/check-answer";
import { scoreMessage, type ScoreTone } from "@/lib/content/score-tone";
import type { ReviewItem } from "@/lib/learn/review";
import { cn } from "@/lib/utils";

const SENTENCE: Record<ScoreTone, string> = {
  low: "A review is meant to find the gaps, and you have found some. The lessons below are worth another look, then try again.",
  average: "Good progress. Open the lessons below for the ones you missed, and they will stick.",
  high: "Excellent. What you learned in this module is staying with you.",
};

/**
 * "Review this module": a short quiz of questions from lessons the learner has completed. It looks and behaves like a lesson
 * quiz (the same question block), but it is not part of lesson progress and nothing gates on it. When it is finished the
 * answers go into the quiz history, so weak topics stay accurate.
 */
export function ModuleReview({ moduleId, moduleNumber, moduleTitle, items }: { moduleId: string; moduleNumber: number; moduleTitle: string; items: ReviewItem[] }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Given>>({});
  const [isFinished, setIsFinished] = useState(false);
  const [announcement, setAnnouncement] = useState({ n: 0, text: "" });
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirstQuestion = useRef(true);

  const item = items[index];
  const given = answers[item.question.id];
  const isLast = index === items.length - 1;

  // Each new question takes focus, so keyboard and screen reader users start at the question.
  useEffect(() => {
    if (isFirstQuestion.current) {
      isFirstQuestion.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [index]);

  function answer(next: Given) {
    if (given) return;
    setAnswers({ ...answers, [item.question.id]: next });
    setAnnouncement((a) => ({ n: a.n + 1, text: `${isCorrect(item.question, next) ? "Richtig!" : "Falsch."} ${item.question.why}` }));
  }

  function next() {
    if (!isLast) {
      setIndex(index + 1);
      return;
    }
    setIsFinished(true);
    // Saved once, when the review is finished. A failure changes nothing for the learner.
    void recordReview({
      moduleId,
      answers: items.map((entry) => ({ lessonId: entry.lessonId, questionId: entry.question.id, given: answers[entry.question.id] })).filter((entry) => entry.given),
    });
  }

  function again() {
    setAnswers({});
    setIndex(0);
    setIsFinished(false);
  }

  const results = items.map((entry) => ({ entry, right: answers[entry.question.id] ? isCorrect(entry.question, answers[entry.question.id]) : false }));
  const score = results.filter((r) => r.right).length;
  const missedLessons = [...new Map(results.filter((r) => !r.right).map((r) => [r.entry.lessonId, r.entry])).values()];
  const message = scoreMessage(score, items.length);

  return (
    <div className="lb-player flex h-dvh flex-col bg-background text-foreground">
      <header className="shrink-0 border-b border-line bg-surface">
        <div className="mx-auto flex w-full max-w-5xl items-center gap-3 px-4 pb-2 pt-3 sm:px-6">
          <Link href="/learn" aria-label="Close review" className={cn("grid size-11 shrink-0 place-items-center rounded-full hover:bg-secondary/50", FOCUS_RING)}>
            <X size={20} aria-hidden />
          </Link>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">
              Review · Module {moduleNumber} · {moduleTitle}
            </p>
            <p className="truncate text-sm text-ink-2">{isFinished ? "Done" : `Question ${index + 1} of ${items.length}`}</p>
          </div>
        </div>
        <div className="mx-auto w-full max-w-5xl px-4 pb-3 sm:px-6">
          <StepProgress total={items.length} current={isFinished ? items.length : index} fraction={given && !isFinished ? 1 : 0} />
        </div>
      </header>

      <main className="relative min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
          {isFinished ? (
            <section aria-labelledby="review-done" className="space-y-6">
              <div className="space-y-2">
                <p className={LABEL}>Module review</p>
                <h1 id="review-done" tabIndex={-1} className="text-title-lg outline-none">
                  <German>{message.heading}</German>
                </h1>
                <p className="text-title">
                  You got {score} of {items.length}.
                </p>
                <p className="text-ink-2">{SENTENCE[message.tone]}</p>
              </div>

              {missedLessons.length > 0 && (
                <section aria-labelledby="review-missed" className="space-y-3 rounded-lg border border-line bg-surface p-5">
                  <h2 id="review-missed" className="text-title">
                    Worth another look
                  </h2>
                  <ul className="divide-y divide-line">
                    {missedLessons.map((entry) => (
                      <li key={entry.lessonId} className="flex items-center justify-between gap-3 py-2">
                        <span>
                          Lesson {entry.lessonNumber} · <German>{entry.lessonTitle}</German>
                        </span>
                        <Button asChild variant="outline" size="sm" className="min-h-11 shrink-0">
                          <Link href={`/learn/${entry.lessonId}`}>Open lesson</Link>
                        </Button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <div className="flex flex-wrap gap-3">
                <Button asChild size="lg">
                  <Link href="/learn">Back to the course</Link>
                </Button>
                <Button type="button" variant="outline" size="lg" onClick={again}>
                  Try these again
                </Button>
              </div>
            </section>
          ) : (
            <>
              <p className="text-sm text-ink-2">
                From Lesson {item.lessonNumber}: <German>{item.lessonTitle}</German>
              </p>
              <QuestionBlock key={item.question.id} question={item.question} given={given} onAnswer={answer} headingRef={headingRef} />
            </>
          )}
        </div>
      </main>

      {!isFinished && (
        <footer className="shrink-0 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
          <div className="mx-auto flex w-full max-w-5xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <Button type="button" variant="ghost" className="text-ink-2" disabled={index === 0} onClick={() => setIndex(index - 1)}>
              Back
            </Button>
            <p className="order-last basis-full text-center text-sm text-ink-2 sm:order-none sm:basis-0 sm:flex-1">{given ? "" : "Pick an answer to go on"}</p>
            <Button type="button" size="lg" className="ml-auto" disabled={!given} onClick={next}>
              {isLast ? "See my results" : "Next question"}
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
