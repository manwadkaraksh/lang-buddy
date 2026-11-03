"use client";

import { useEffect, useRef, useState } from "react";
import { recordAnswer } from "@/app/(app)/practice/actions";
import { QuizFeedback } from "@/components/QuizFeedback";
import { QuizQuestion } from "@/components/QuizQuestion";
import { Button } from "@/components/ui/button";
import { isPluralCorrect } from "@/lib/quiz/check-plural";
import type { QuizQuestion as Question } from "@/lib/quiz/types";

export type QuizResult = { question: Question; correct: boolean };

/**
 * Runs one quiz: a question at a time, instant feedback after each answer, and each answer saved as it is given
 * (so ending early keeps what was answered). The answer is checked here for instant feedback; the server records it.
 */
/** Saves one answer: the Collection quiz's by default; the A1 quiz passes its own. */
type RecordAnswer = (question: Question, correct: boolean) => Promise<{ ok: boolean }>;

const recordWordAnswer: RecordAnswer = (question, correct) => {
  const subject = question.kind === "note_blank" ? { noteId: question.noteId } : { wordId: question.wordId };
  // The Collection quiz has no a1_choice questions; the A1 quiz always passes its own recorder.
  return recordAnswer({ ...subject, questionType: question.kind as Exclude<Question["kind"], "a1_choice">, topic: question.topic, correct });
};

export function QuizSession({
  questions,
  onFinish,
  onExit,
  onRecord = recordWordAnswer,
}: {
  questions: Question[];
  /** `unsavedCount` is how many answers could not be saved. */
  onFinish: (results: QuizResult[], unsavedCount: number) => void;
  onExit: () => void;
  onRecord?: RecordAnswer;
}) {
  const [index, setIndex] = useState(0);
  const [given, setGiven] = useState<string | null>(null);
  const [results, setResults] = useState<QuizResult[]>([]);
  const [unsavedCount, setUnsavedCount] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const question = questions[index];
  const isLast = index === questions.length - 1;
  const isCorrect = given !== null && (question.kind === "plural" ? isPluralCorrect(given, question.answer) : given === question.answer);

  // Each new question starts with the cursor on its heading.
  // <main> is the scroller, so it is returned to the top too: the next question is never left below the fold.
  useEffect(() => {
    headingRef.current?.closest("main")?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [index]);

  function answer(value: string) {
    if (given !== null) return;
    const correct = question.kind === "plural" ? isPluralCorrect(value, question.answer) : value === question.answer;
    setGiven(value);
    setResults((previous) => [...previous, { question, correct }]);
    void onRecord(question, correct)
      .then((outcome) => !outcome.ok && setUnsavedCount((count) => count + 1))
      .catch(() => setUnsavedCount((count) => count + 1));
  }

  // Keys 1 to 4 choose an option (multiple choice only; the typed plural keeps the keyboard to itself).
  useEffect(() => {
    if (given !== null || !("options" in question)) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]")) return;
      const choice = question.kind !== "plural" && "options" in question ? question.options[Number(event.key) - 1] : undefined;
      if (choice !== undefined) answer(choice);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function next() {
    if (given === null) return;
    if (isLast) {
      onFinish(results, unsavedCount);
      return;
    }
    setIndex(index + 1);
    setGiven(null);
  }

  return (
    <section aria-label="Quiz" className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm font-semibold text-ink-2">
          Question {index + 1} of {questions.length}
        </p>
        <Button type="button" variant="ghost" size="sm" onClick={onExit}>
          End quiz
        </Button>
      </div>
      <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-brand transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${((index + (given === null ? 0 : 1)) / questions.length) * 100}%` }}
        />
      </div>
      <div className="rounded-lg border border-line bg-surface p-5 md:p-6">
        <QuizQuestion
          question={question}
          given={given}
          isCorrect={given === null ? null : isCorrect}
          onAnswer={answer}
          headingRef={headingRef}
        />
        <QuizFeedback
          question={given === null ? null : question}
          given={given ?? ""}
          isCorrect={isCorrect}
          isLast={isLast}
          onContinue={next}
        />
      </div>
      {"options" in question && (
        <p className="hidden text-center text-sm text-ink-2 md:block">
          Keys: <strong className="font-semibold text-ink">1–{question.options.length}</strong> to choose,{" "}
          <strong className="font-semibold text-ink">Enter</strong> to continue.
        </p>
      )}
    </section>
  );
}
