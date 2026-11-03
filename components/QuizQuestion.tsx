"use client";

import { useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArticlePill } from "@/components/ArticlePill";
import { BLANK_MARK, type QuizQuestion as Question, type WordQuestion } from "@/lib/quiz/types";
import { UmlautKeys } from "@/components/UmlautKeys";
import { useFocusOnMount } from "@/hooks/use-focus-on-mount";
import { cn } from "@/lib/utils";
import { hideGender } from "@/lib/quiz/hide-gender";

const LABEL_CLASS = "text-label uppercase text-ink-2";

const KIND_LABEL: Record<Question["kind"], string> = {
  meaning: "Meaning",
  article: "Article",
  blank: "Fill in the blank",
  note_blank: "Fill in the blank",
  plural: "Plural",
  a1_choice: "Choose",
};

const NOTE_FORMAT_LABEL = {
  gap: "Fill in the blank",
  situation: "What do you say?",
  translate: "In German",
  mistake: "Spot the right one",
  meaning: "Meaning",
} as const;

function labelFor(question: Question): string {
  if (question.kind === "a1_choice") return question.label;
  return question.kind === "note_blank" ? NOTE_FORMAT_LABEL[question.format ?? "gap"] : KIND_LABEL[question.kind];
}

/** A German sentence with a visible gap where the answer goes. */
function BlankSentence({ sentence }: { sentence: string }) {
  const [before, after] = sentence.split(BLANK_MARK);
  return (
    <span lang="de" className="font-german">
      {before}
      <span role="img" aria-label="blank" className="mx-1 inline-block min-w-14 border-b-2 border-ink align-baseline">
        &nbsp;
      </span>
      {after}
    </span>
  );
}

/** The German word as it is asked about: the article pill (when it would not give the answer away) and the word. */
function GermanWord({ question, showArticle }: { question: WordQuestion; showArticle: boolean }) {
  return (
    <span className="inline-flex items-baseline gap-2">
      {showArticle && question.article && <ArticlePill article={question.article} />}
      <span lang="de" className="font-german">
        {question.lemma}
      </span>
    </span>
  );
}

function Prompt({ question }: { question: Question }) {
  switch (question.kind) {
    case "meaning":
      return (
        <>
          What does <GermanWord question={question} showArticle /> mean?
        </>
      );
    case "article":
      return (
        <>
          Which article goes with <GermanWord question={question} showArticle={false} />?
        </>
      );
    case "plural":
      return (
        <>
          What is the plural of <GermanWord question={question} showArticle />?
        </>
      );
    case "blank":
      return <BlankSentence sentence={question.sentence} />;
    case "a1_choice":
      return question.sentence ? <BlankSentence sentence={question.sentence} /> : <>{question.prompt}</>;
    case "note_blank":
      // A gap in a new sentence, or an English question (with the German phrase under it for "meaning").
      return question.format && question.format !== "gap" ? (
        <>
          {question.prompt}
          {question.german && (
            <span lang="de" className="mt-2 block font-german">
              {question.german}
            </span>
          )}
        </>
      ) : (
        <BlankSentence sentence={question.sentence} />
      );
  }
}

/** A small English line under the question, so a new word is never a guessing game. */
function hintFor(question: Question): string | null {
  // Gender markers such as "(f)" are removed: under an article question they would be the answer.
  if (question.kind === "article" || question.kind === "plural") return hideGender(question.english) || null;
  if (question.kind === "blank") return `The missing word is a form of ${question.lemma} (${hideGender(question.english)}).`;
  if (question.kind === "note_blank" || question.kind === "a1_choice") return question.hint || null;
  return null;
}

function OptionButtons({
  question,
  given,
  onAnswer,
}: {
  question: Extract<Question, { options: string[] }>;
  given: string | null;
  onAnswer: (given: string) => void;
}) {
  const isDone = given !== null;
  const isGerman =
    question.kind !== "meaning" &&
    !((question.kind === "note_blank" || question.kind === "a1_choice") && question.optionsAre === "en");
  return (
    <div className={cn("grid gap-3", question.kind === "article" ? "grid-cols-3" : "grid-cols-1 sm:grid-cols-2")}>
      {question.options.map((option, index) => {
        const isRight = isDone && option === question.answer;
        const isWrongPick = isDone && option === given && option !== question.answer;
        return (
          <button
            key={option}
            type="button"
            disabled={isDone}
            onClick={() => onAnswer(option)}
            aria-keyshortcuts={String(index + 1)}
            lang={isGerman ? "de" : undefined}
            className={cn(
              "flex min-h-11 w-full items-center justify-between gap-3 rounded-md border px-4 py-3 text-left text-base font-semibold transition-colors duration-200 ease-out focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background motion-reduce:transition-none",
              !isDone && "border-line bg-surface hover:bg-secondary/50",
              isDone && "cursor-default border-line bg-surface text-ink-2",
              // The right option is green with a check, a wrong pick is red with an X; the label stays in the normal
              // text colour (red on its wash is too faint for body text) and the icon carries the meaning too.
              isRight && "border-brand bg-brand-wash text-brand-ink shadow-[inset_0_0_0_1px_hsl(var(--brand))]",
              isWrongPick && "border-wrong bg-wrong-wash text-ink shadow-[inset_0_0_0_1px_hsl(var(--wrong))]",
            )}
          >
            <span className="flex items-center gap-3">
              {/* The number is the keyboard shortcut; phones have no keyboard, so it is only drawn from md. */}
              <span aria-hidden className="hidden size-6 place-items-center rounded-full border border-line text-xs font-semibold text-ink-2 md:grid">
                {index + 1}
              </span>
              {option}
            </span>
            {isRight && <Check size={18} aria-hidden />}
            {isWrongPick && <X size={18} aria-hidden className="text-wrong" />}
          </button>
        );
      })}
    </div>
  );
}

function PluralForm({
  given,
  isCorrect,
  onAnswer,
}: {
  given: string | null;
  /** Whether the typed answer was right; null until answered. */
  isCorrect: boolean | null;
  onAnswer: (given: string) => void;
}) {
  const [typed, setTyped] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const isDone = given !== null;
  useFocusOnMount(inputRef, !isDone);

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!isDone && typed.trim()) onAnswer(typed);
      }}
    >
      <label htmlFor="quiz-plural" className="block text-sm font-semibold text-ink-2">
        Plural, without the article
      </label>
      <Input
        ref={inputRef}
        id="quiz-plural"
        aria-describedby="quiz-question"
        lang="de"
        value={isDone ? given : typed}
        onChange={(event) => setTyped(event.target.value)}
        disabled={isDone}
        className={cn(
          isCorrect === true && "border-brand bg-brand-wash disabled:opacity-100",
          isCorrect === false && "border-wrong bg-wrong-wash disabled:opacity-100",
        )}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
      />
      <div className="flex flex-wrap items-center gap-2">
        <UmlautKeys inputRef={inputRef} onValue={setTyped} disabled={isDone} />
        <Button type="submit" className="ml-auto" disabled={isDone || !typed.trim()}>
          Check
        </Button>
      </div>
    </form>
  );
}

/**
 * One quiz question. Multiple choice answers on tap; the plural is typed. `given` is the answer once the learner
 * has answered (the question then locks and marks the right option with an icon as well as colour).
 * The heading takes focus when the question changes, so keyboard and screen reader users start at the question.
 */
export function QuizQuestion({
  question,
  given,
  isCorrect,
  onAnswer,
  headingRef,
}: {
  question: Question;
  given: string | null;
  /** Whether the answer was right; null until answered. */
  isCorrect: boolean | null;
  onAnswer: (given: string) => void;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  const hint = hintFor(question);
  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className={LABEL_CLASS}>{labelFor(question)}</p>
        <h2 id="quiz-question" ref={headingRef} tabIndex={-1} className="text-title outline-none">
          <Prompt question={question} />
        </h2>
        {hint && <p className="text-ink-2">{hint}</p>}
        {question.kind === "note_blank" && <p className="text-sm text-ink-2">From the note: {question.noteTitle}</p>}
      </div>
      {question.kind === "plural" ? (
        // Remounted for every question, so the typed text never carries over.
        <PluralForm key={question.id} given={given} isCorrect={isCorrect} onAnswer={onAnswer} />
      ) : (
        <OptionButtons question={question} given={given} onAnswer={onAnswer} />
      )}
    </div>
  );
}
