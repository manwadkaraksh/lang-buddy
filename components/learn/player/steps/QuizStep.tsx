"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleCheck, CircleX, X } from "lucide-react";
import { German } from "@/components/learn/German";
import { ListenButton } from "@/components/ListenButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FOCUS_RING, LABEL, OPTION_IDLE, OPTION_LOCKED, OPTION_RIGHT, OPTION_WRONG } from "@/components/learn/styles";
import { correctAnswerText, isCorrect, typedSpellingNote, type Given, type Question } from "@/lib/content/check-answer";
import { UmlautKeys } from "@/components/UmlautKeys";
import { useFocusOnMount } from "@/hooks/use-focus-on-mount";
import { cn } from "@/lib/utils";
import { StepHeader } from "../StepHeader";
import type { StepProps } from "../player-types";

const OPTION_BASE =
  "flex min-h-11 w-full items-center justify-between gap-3 rounded-md border px-4 py-3 text-left text-base font-semibold transition-colors duration-200 ease-out motion-reduce:transition-none";

function ChoiceOptions({
  question,
  given,
  onAnswer,
}: {
  question: Extract<Question, { kind: "choice" | "listen" }>;
  given: Given | undefined;
  onAnswer: (given: Given) => void;
}) {
  // Options are German unless a listen question says they are the English meaning.
  const Option = question.kind === "listen" && question.optionsAre === "en" ? "span" : German;
  const pickedIndex = given?.kind === "choice" ? given.index : null;
  const isDone = given !== undefined;
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {question.options.map((option, index) => {
        const isRight = isDone && index === question.answer;
        const isWrongPick = isDone && index === pickedIndex && index !== question.answer;
        return (
          <li key={option}>
            <button
              type="button"
              disabled={isDone}
              onClick={() => onAnswer({ kind: "choice", index })}
              className={cn(
                OPTION_BASE,
                FOCUS_RING,
                !isDone && OPTION_IDLE,
                isDone && OPTION_LOCKED,
                isRight && OPTION_RIGHT,
                isWrongPick && cn(OPTION_WRONG, "lb-wrong"),
              )}
            >
              <Option>{option}</Option>
              {isRight && <Check size={18} aria-hidden />}
              {isWrongPick && <X size={18} aria-hidden className="text-wrong" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * The audio part of a listen question: a Play button and, for anyone who cannot listen right now, a way round it. When the question has
 * a hint (the English meaning, never the German, which the options often contain) that is what opens; otherwise "Show the text instead".
 * The German stays hidden until the learner answers (then it is shown with the feedback), so it is a real listening check.
 */
function ListenPrompt({ question, isDone }: { question: Extract<Question, { kind: "listen" }>; isDone: boolean }) {
  const [isTextShown, setIsTextShown] = useState(false);
  const request = { text: question.audio.text, who: question.audio.who };
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-3">
        <ListenButton request={request} label="the sentence" appearance="text" className="min-h-11 border border-line px-4" />
        {!isDone && !isTextShown && (
          <button type="button" onClick={() => setIsTextShown(true)} className={cn("min-h-11 rounded-full px-2 text-sm font-semibold underline decoration-dotted underline-offset-4", FOCUS_RING)}>
            {question.hint ? "Can't listen right now? Show a hint" : "Show the text instead"}
          </button>
        )}
      </div>
      {isDone && (
        <p>
          <span className={LABEL}>You heard</span> <German className="text-german" tappable>{question.audio.text}</German>
        </p>
      )}
      {!isDone && isTextShown && (
        <p>
          {question.hint ? (
            <>
              <span className={LABEL}>Hint</span> {question.hint}
            </>
          ) : (
            <>
              <span className={LABEL}>The text</span> <German className="text-german">{question.audio.text}</German>
            </>
          )}
        </p>
      )}
    </div>
  );
}

/** Tap the words in order to build the sentence. */
function OrderTokens({
  question,
  given,
  onAnswer,
}: {
  question: Extract<Question, { kind: "order" }>;
  given: Given | undefined;
  onAnswer: (given: Given) => void;
}) {
  const [picked, setPicked] = useState<number[]>([]);
  const isDone = given !== undefined;
  const shown = given?.kind === "order" ? given.order : picked;
  const wasRight = isDone && isCorrect(question, given);
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-ink-2">Your sentence</p>
      <ol
        aria-label="Your sentence"
        className={cn(
          "flex min-h-14 flex-wrap items-center gap-2 rounded-md border p-2",
          !isDone && "border-line",
          isDone && wasRight && "border-brand bg-brand-wash",
          isDone && !wasRight && cn("border-wrong bg-wrong-wash", "lb-wrong"),
        )}
      >
        {shown.map((tokenIndex) => (
          <li key={tokenIndex}>
            <button
              type="button"
              disabled={isDone}
              onClick={() => setPicked(picked.filter((i) => i !== tokenIndex))}
              className={cn("min-h-11 rounded-full border border-line bg-surface px-4 text-base font-semibold", FOCUS_RING)}
            >
              <German>{question.tokens[tokenIndex]}</German>
            </button>
          </li>
        ))}
      </ol>
      <p className="text-sm font-semibold text-ink-2">Words</p>
      <ul className="flex flex-wrap gap-2">
        {question.tokens.map((token, tokenIndex) => (
          <li key={tokenIndex}>
            <button
              type="button"
              disabled={isDone || picked.includes(tokenIndex)}
              onClick={() => setPicked([...picked, tokenIndex])}
              className={cn("min-h-11 rounded-full border border-line bg-surface px-4 text-base font-semibold disabled:opacity-40", FOCUS_RING)}
            >
              <German>{token}</German>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button type="button" variant="outline" disabled={isDone || picked.length === 0} onClick={() => setPicked([])}>
          Clear
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={isDone || picked.length !== question.tokens.length}
          onClick={() => onAnswer({ kind: "order", order: picked })}
        >
          Check
        </Button>
      </div>
    </div>
  );
}

function TypedAnswer({
  question,
  given,
  onAnswer,
}: {
  question: Extract<Question, { kind: "typed" }>;
  given: Given | undefined;
  onAnswer: (given: Given) => void;
}) {
  const [typed, setTyped] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const isDone = given !== undefined;
  const wasRight = isDone && isCorrect(question, given);
  useFocusOnMount(inputRef, !isDone);

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isDone && typed.trim()) onAnswer({ kind: "typed", text: typed });
      }}
    >
      <label htmlFor={`${question.id}-input`} className="block text-sm font-semibold text-ink-2">
        Your answer, in German
      </label>
      <Input
        ref={inputRef}
        id={`${question.id}-input`}
        aria-describedby={`${question.id}-question`}
        lang="de"
        value={given?.kind === "typed" ? given.text : typed}
        onChange={(event) => setTyped(event.target.value)}
        disabled={isDone}
        className={cn(
          isDone && wasRight && "border-brand bg-brand-wash disabled:opacity-100",
          isDone && !wasRight && "lb-wrong border-wrong bg-wrong-wash disabled:opacity-100",
        )}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      <div className="flex flex-wrap items-center gap-2">
        <UmlautKeys inputRef={inputRef} onValue={setTyped} disabled={isDone} />
        <Button type="submit" variant="secondary" className="ml-auto" disabled={isDone || !typed.trim()}>
          Check
        </Button>
      </div>
    </form>
  );
}

/** One question at a time. Answers lock; feedback sits under the question (no pop-up) and the footer Continue takes focus. */
/**
 * One quiz question: the prompt, the way to answer it and, once answered, the right/wrong feedback inside the card. Used by the
 * lesson quiz and by the module review, so both look and behave the same.
 */
export function QuestionBlock({
  question,
  given,
  onAnswer,
  headingRef,
}: {
  question: Question;
  given: Given | undefined;
  onAnswer: (given: Given) => void;
  headingRef?: React.Ref<HTMLHeadingElement>;
}) {
  const result = given ? isCorrect(question, given) : null;
  const answerText = correctAnswerText(question);
  // Right, but written with ae/oe/ue/ss: say so kindly and show the real spelling (PRD 8.5).
  const spellingNote = given ? typedSpellingNote(question, given) : null;
  // A wrong pick on a choice question gets the reason that option is wrong, when the lesson has one.
  const wrongPick =
    given?.kind === "choice" && result === false && (question.kind === "choice" || question.kind === "listen") ? given.index : null;
  const wrongPickText = wrongPick !== null && question.kind !== "typed" && question.kind !== "order" ? question.whyNot?.[wrongPick] : undefined;
  const wrongPickNote =
    wrongPick !== null && wrongPickText && (question.kind === "choice" || question.kind === "listen")
      ? { option: question.options[wrongPick], text: wrongPickText }
      : null;
  return (
    <section className="space-y-5 rounded-lg border border-line bg-surface p-5">
      <h2 id={`${question.id}-question`} ref={headingRef} tabIndex={-1} className="text-title outline-none">
        {question.q}
      </h2>
      {question.gloss && <p className="-mt-3 text-sm text-ink-2">{question.gloss}</p>}

      {/* Remounted for every question, so typed text and picked words never carry over. */}
      {question.kind === "choice" && <ChoiceOptions key={question.id} question={question} given={given} onAnswer={onAnswer} />}
      {question.kind === "listen" && (
        <>
          <ListenPrompt key={`${question.id}-audio`} question={question} isDone={given !== undefined} />
          <ChoiceOptions key={question.id} question={question} given={given} onAnswer={onAnswer} />
        </>
      )}
      {question.kind === "order" && <OrderTokens key={question.id} question={question} given={given} onAnswer={onAnswer} />}
      {question.kind === "typed" && <TypedAnswer key={question.id} question={question} given={given} onAnswer={onAnswer} />}

      {result !== null && (
        <div className="space-y-3 rounded-md border border-line p-4 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200">
          <p className={cn("flex items-center gap-2 text-title", result ? "text-brand-ink" : "text-wrong")}>
            {result ? <CircleCheck size={22} aria-hidden /> : <CircleX size={22} aria-hidden />}
            <German>{result ? "Richtig!" : "Falsch"}</German>
          </p>
          {answerText && (
            <div className="space-y-2">
              <p className={LABEL}>{result ? "Answer" : "The answer is"}</p>
              <German className="text-german" tappable={question.kind === "order"}>{answerText}</German>
            </div>
          )}
          {result && spellingNote && (
            <p className="text-ink-2">
              You wrote the ae, oe, ue or ss way, which is fine. It&apos;s spelled <German className="font-semibold">{spellingNote}</German>.
            </p>
          )}
          <p>{question.why}</p>
          {wrongPickNote && (
            <div className="space-y-1">
              <p className={LABEL}>Why not {wrongPickNote.option}</p>
              <p>{wrongPickNote.text}</p>
            </div>
          )}
          {question.explain && (
            <div className="space-y-1">
              <p className={LABEL}>Good to know</p>
              <p className="text-ink-2">{question.explain}</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function QuizStep({ step, ctx }: StepProps<"quiz">) {
  const { state, dispatch, announce } = ctx;
  const question = step.questions[state.quizIndex];
  const given = state.answers[question.id];
  const questionRef = useRef<HTMLHeadingElement>(null);

  // Each new question takes focus, so keyboard and screen reader users start at the question.
  const isFirstQuestion = useRef(true);
  useEffect(() => {
    if (isFirstQuestion.current) {
      isFirstQuestion.current = false;
      return;
    }
    questionRef.current?.focus({ preventScroll: true });
  }, [state.quizIndex]);

  function answer(next: Given) {
    dispatch({ type: "answer", questionId: question.id, given: next });
    announce(`${isCorrect(question, next) ? "Richtig!" : "Falsch."} ${question.why}`);
  }

  return (
    <div className="space-y-6">
      <StepHeader eyebrow="Quiz" title={step.title} headingRef={ctx.headingRef}>
        <p className="text-ink-2">
          Question {state.quizIndex + 1} of {step.questions.length}
        </p>
      </StepHeader>

      <ol aria-label="Quiz results so far" className="flex gap-2">
        {step.questions.map((q, i) => {
          const a = state.answers[q.id];
          const right = a ? isCorrect(q, a) : null;
          return (
            <li
              key={q.id}
              className={cn(
                "grid size-6 place-items-center rounded-full border text-xs",
                right === true && "border-brand bg-brand-wash text-brand-ink",
                right === false && "border-wrong bg-wrong-wash text-wrong",
                right === null && "border-line text-ink-2",
                i === state.quizIndex && "ring-1 ring-ring ring-offset-2 ring-offset-background",
              )}
            >
              {right === true && <Check size={12} aria-hidden />}
              {right === false && <X size={12} aria-hidden />}
              <span className="sr-only">
                Question {i + 1}: {right === null ? "not answered" : right ? "right" : "wrong"}
              </span>
            </li>
          );
        })}
      </ol>

      <QuestionBlock question={question} given={given} onAnswer={answer} headingRef={questionRef} />
    </div>
  );
}
