"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { RichGloss } from "@/components/learn/GlossaryText";
import { LABEL } from "@/components/learn/styles";
import { Button } from "@/components/ui/button";
import { isCorrect, type Given } from "@/lib/content/check-answer";
import { StepHeader } from "../StepHeader";
import { stepHint } from "../player-copy";
import type { StepProps } from "../player-types";
import { QuestionBlock } from "./QuizStep";

/**
 * Grammar practice straight after the grammar is taught: the rule in one line, then drills (pick the form, put the words in
 * order, type it) with the reason after each answer. Every drill is on one screen so the rule stays in view. Answers are saved
 * like the quiz's but never scored, and the ones missed can be tried again as often as the learner likes.
 */
export function PracticeStep({ step, ctx }: StepProps<"practice">) {
  const { state, dispatch, announce } = ctx;
  const firstQuestionRef = useRef<HTMLHeadingElement>(null);
  // After "Try again", the first cleared question takes focus.
  const [retry, setRetry] = useState<{ from: string; round: number } | null>(null);
  useEffect(() => {
    if (retry) firstQuestionRef.current?.focus();
  }, [retry]);
  const answered = step.questions.filter((question) => state.answers[question.id]);
  const missed = answered.filter((question) => !isCorrect(question, state.answers[question.id]));
  const isDone = answered.length === step.questions.length;

  function answer(questionId: string, given: Given) {
    const question = step.questions.find((q) => q.id === questionId)!;
    dispatch({ type: "answer", questionId, given });
    announce(`${isCorrect(question, given) ? "Richtig!" : "Falsch."} ${question.why}`);
  }

  function tryAgain() {
    dispatch({ type: "retryAnswers", questionIds: missed.map((question) => question.id) });
    announce(`${missed.length === 1 ? "One question is" : `${missed.length} questions are`} ready to try again.`);
    setRetry((previous) => ({ from: missed[0].id, round: (previous?.round ?? 0) + 1 }));
  }

  return (
    <div className="space-y-6">
      <StepHeader eyebrow="Practise it" title={step.title} headingRef={ctx.headingRef} hint={stepHint(ctx.lesson, step)} />

      <section aria-label="The rule" className="space-y-1 rounded-md bg-brand-wash p-4">
        <p className={LABEL}>The rule</p>
        <RichGloss id="rule" text={step.rule} className="font-semibold" />
      </section>

      <ol aria-label="Practice questions" className="space-y-4">
        {step.questions.map((question, index) => (
          <li key={question.id} className="space-y-2">
            <p className={LABEL}>
              {index + 1} of {step.questions.length}
            </p>
            <QuestionBlock
              question={question}
              given={state.answers[question.id]}
              onAnswer={(given) => answer(question.id, given)}
              headingRef={question.id === retry?.from ? firstQuestionRef : undefined}
            />
          </li>
        ))}
      </ol>

      {isDone && (
        <div className="space-y-3 rounded-md border border-line bg-surface p-4">
          <p className="font-semibold">
            {missed.length === 0
              ? `All ${step.questions.length} right. You've got this rule.`
              : `${step.questions.length - missed.length} of ${step.questions.length} right. Practice doesn't count towards your score, so try the others again.`}
          </p>
          {missed.length > 0 && (
            <Button type="button" variant="outline" onClick={tryAgain} className="min-h-11">
              <RotateCcw aria-hidden />
              Try the {missed.length === 1 ? "one" : missed.length} you missed again
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
