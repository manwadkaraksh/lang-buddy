"use client";

import { useEffect, useRef } from "react";
import { CircleCheck, CircleX } from "lucide-react";
import { A1WordAnswer } from "@/components/A1WordAnswer";
import { ArticlePill } from "@/components/ArticlePill";
import { Button } from "@/components/ui/button";
import { pluralSpellingNote } from "@/lib/quiz/check-plural";
import { pluralMiss } from "@/lib/quiz/explain-noun";
import { BLANK_MARK, type QuizQuestion } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/** The right answer, written out the way the learner should remember it. */
function CorrectAnswer({ question }: { question: QuizQuestion }) {
  if (question.kind === "a1_choice") {
    if (!question.sentence) return <p lang={question.optionsAre === "en" ? undefined : "de"} className="font-german text-german font-bold">{question.answer}</p>;
    const [before, after] = question.sentence.split(BLANK_MARK);
    return (
      <p lang="de" className="font-german text-german">
        {before}
        <strong className="font-bold">{question.answer}</strong>
        {after}
      </p>
    );
  }
  if (question.kind === "note_blank" && question.format && question.format !== "gap") {
    return (
      <p lang={question.optionsAre === "en" ? undefined : "de"} className="font-german text-german font-bold">
        {question.answer}
      </p>
    );
  }
  if (question.kind === "blank" || question.kind === "note_blank") {
    const [before, after] = question.sentence.split(BLANK_MARK);
    return (
      <p lang="de" className="font-german text-german">
        {before}
        <strong className="font-bold">{question.answer}</strong>
        {after}
      </p>
    );
  }
  if (question.kind === "meaning") {
    return (
      <p className="flex flex-wrap items-baseline gap-x-2 text-german font-semibold">
        {question.article && <ArticlePill article={question.article} />}
        <span lang="de">{question.lemma}</span>
        <span className="text-ink-2">=</span>
        <span>{question.answer}</span>
      </p>
    );
  }
  if (question.kind === "article") {
    return (
      <p className="flex flex-wrap items-baseline gap-2 text-german font-semibold">
        <ArticlePill article={question.article} />
        <span lang="de">{question.lemma}</span>
      </p>
    );
  }
  return (
    <p className="flex flex-wrap items-baseline gap-2 text-german font-semibold">
      <ArticlePill article="die" />
      <span lang="de">{question.answer}</span>
    </p>
  );
}

/**
 * Feedback right under the answered question, inside the quiz card (no pop-up, so nothing covers the question and
 * nothing extra opens on a phone). A right answer has a check and "Richtig!"; a wrong one has an X and "Falsch", and
 * the options above carry the green and red, so colour is never the only signal. It then shows the answer (for typed
 * and fill-in questions) and the explanation, and a Continue button that takes focus (and scrolls into view) so the
 * next step is one keypress or tap away.
 * The wrapper is always on the page and announces politely, so a screen reader reads the result as it appears.
 */
export function QuizFeedback({
  question,
  given,
  isCorrect,
  isLast,
  onContinue,
}: {
  /** Null while the learner has not answered: nothing is shown. */
  question: QuizQuestion | null;
  given: string;
  isCorrect: boolean;
  isLast: boolean;
  onContinue: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!question) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    panelRef.current?.scrollIntoView({ block: "nearest", behavior: reduceMotion ? "auto" : "smooth" });
    continueRef.current?.focus({ preventScroll: true });
  }, [question]);

  // A multiple-choice answer already shows in the options (green check), so only typed and fill-in answers repeat it.
  const showsAnswer =
    question !== null && question.kind !== "meaning" && question.kind !== "article" && !(question.kind === "a1_choice" && !question.sentence);
  // A right plural typed with ae/oe/ue/ss ("Buecher"): say so kindly and show the real spelling (PRD 8.5).
  const spellingNote = question !== null && question.kind === "plural" && isCorrect ? pluralSpellingNote(given, question.answer) : null;

  // A wrong typed plural: say what is off (the umlaut, the singular written again, the ending) before the explanation.
  const pluralHint = question !== null && question.kind === "plural" && !isCorrect && given ? pluralMiss(given, question.lemma, question.answer) : null;

  return (
    <div aria-live="polite">
      {question && (
        <div
          ref={panelRef}
          className="mt-5 space-y-4 rounded-md border border-line p-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
        >
          <p className={cn("flex items-center gap-2 text-title", isCorrect ? "text-brand-ink" : "text-wrong")}>
            {isCorrect ? <CircleCheck size={22} aria-hidden /> : <CircleX size={22} aria-hidden />}
            <span lang="de">{isCorrect ? "Richtig!" : "Falsch"}</span>
          </p>
          {(showsAnswer || (!isCorrect && given)) && (
            <div className="space-y-2">
              {showsAnswer && (
                <>
                  <p className={LABEL}>{isCorrect ? "Answer" : "The answer is"}</p>
                  <CorrectAnswer question={question} />
                </>
              )}
              {!isCorrect && given && (
                <p className="text-ink-2">
                  You {question.kind === "plural" ? "wrote" : "chose"}{" "}
                  <span lang={question.kind === "meaning" ? undefined : "de"} className="font-semibold">
                    &ldquo;{given}&rdquo;
                  </span>
                  .
                </p>
              )}
            </div>
          )}
          {spellingNote && (
            <p className="text-ink-2">
              You wrote the ae, oe, ue or ss way, which is fine. It&apos;s spelled <span lang="de" className="font-semibold">{spellingNote}</span>.
            </p>
          )}
          {pluralHint && <p className="text-ink-2">{pluralHint}</p>}
          <p>{question.explanation}</p>
          {!isCorrect && given && question.optionNotes?.[given] && (
            <div className="space-y-1">
              <p className={LABEL}>Why not &ldquo;{given}&rdquo;</p>
              <p>{question.optionNotes[given]}</p>
            </div>
          )}
          {/* An A1 word-list question always shows the word and what it means, right or wrong. */}
          {question.a1 && <A1WordAnswer about={question.a1} />}
          <Button ref={continueRef} type="button" className="w-full" onClick={onContinue}>
            {isLast ? "See results" : "Continue"}
          </Button>
        </div>
      )}
    </div>
  );
}
