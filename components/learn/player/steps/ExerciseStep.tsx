"use client";

import { useState } from "react";
import { Check, CircleCheck, CircleX, Square, Volume2, X } from "lucide-react";
import { German } from "@/components/learn/German";
import { RichGloss } from "@/components/learn/GlossaryText";
import { PhotoFigure } from "@/components/learn/PhotoFigure";
import { WrittenText } from "@/components/learn/WrittenText";
import { FOCUS_RING, LABEL, OPTION_IDLE, OPTION_LOCKED, OPTION_RIGHT, OPTION_WRONG } from "@/components/learn/styles";
import { Button } from "@/components/ui/button";
import { speakAll, stopSpeaking, useSceneSpeaking } from "@/hooks/use-speak";
import { speakerOfLine } from "@/lib/audio/speaker";
import { isCorrect, type Given } from "@/lib/content/check-answer";
import { exerciseAsQuestion } from "@/lib/content/exercise";
import { getPicture } from "@/lib/content/pictures";
import type { ExerciseQuestion, ExerciseSource, Line } from "@/lib/content/schema";
import { cn } from "@/lib/utils";
import { StepHeader } from "../StepHeader";
import { skillLabel, stepHint } from "../player-copy";
import type { PlayerContext, StepProps } from "../player-types";

const OPTION_BASE =
  "flex min-h-11 w-full items-center justify-between gap-3 rounded-md border px-4 py-2.5 text-left text-base font-semibold transition-colors duration-200 ease-out motion-reduce:transition-none";
const TEXT_BUTTON = cn("min-h-11 rounded-full px-2 text-sm font-semibold underline decoration-dotted underline-offset-4", FOCUS_RING);

/** A German text block: a blank line starts a new paragraph, a single line break stays a line break (addresses, lists, signs). */
function GermanText({ text, tappable }: { text: string; tappable: boolean }) {
  return (
    <div className="space-y-3" lang="de">
      {text.split(/\n\s*\n/).map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line [overflow-wrap:anywhere]">
          <German tappable={tappable}>{paragraph}</German>
        </p>
      ))}
    </div>
  );
}

/** The listening text: played line by line in each speaker's voice. The transcript stays hidden until every question is answered,
 * unless the learner cannot listen right now and asks for it. */
function ListenSource({ source, ctx, isDone }: { source: Extract<ExerciseSource, { kind: "listen" }>; ctx: PlayerContext; isDone: boolean }) {
  const [isShown, setIsShown] = useState(false);
  const isPlaying = useSceneSpeaking();
  const voiced = source.lines.filter((line) => !line.mistake);
  const showTranscript = isDone || isShown;
  return (
    <section aria-label="Listening text" className="space-y-3 rounded-lg border border-line bg-surface p-5">
      {source.place && <p className="text-sm text-ink-2">{source.place}</p>}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          onClick={() => (isPlaying ? stopSpeaking() : void speakAll(voiced.map((line) => ({ text: line.de, ...speakerOfLine(line) }))))}
        >
          {isPlaying ? <Square aria-hidden className="fill-current" /> : <Volume2 aria-hidden />}
          {isPlaying ? "Stop" : "Play the recording"}
        </Button>
        {!showTranscript && (
          <button type="button" onClick={() => setIsShown(true)} className={TEXT_BUTTON}>
            Can&apos;t listen right now? Show the transcript
          </button>
        )}
      </div>
      {showTranscript && (
        <div className="space-y-2 border-t border-line pt-3">
          <p className={LABEL}>Transcript</p>
          <ul className="space-y-2">
            {source.lines.map((line) => (
              <li key={line.id}>
                <span className="font-semibold">{ctx.speakerLabel(line)}:</span>{" "}
                <German tappable={!line.mistake}>{line.de}</German>
                {ctx.state.showEnglish && <span className="block text-sm text-ink-2">{line.en}</span>}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

const FORMAT_LABELS: Record<Extract<ExerciseSource, { kind: "read" }>["format"], string> = {
  email: "E-Mail",
  letter: "Brief",
  ad: "Anzeige",
  notice: "Aushang",
  chat: "Nachricht",
  article: "Zeitungsartikel",
  text: "Text",
};

/** The reading text, shaped like the real thing: an email has Von, An and Betreff; an ad or notice has its heading. */
function ReadSource({ source }: { source: Extract<ExerciseSource, { kind: "read" }> }) {
  const header = [
    ["Von", source.from],
    ["An", source.to],
    ["Betreff", source.subject],
  ].filter((row): row is [string, string] => Boolean(row[1]));
  return (
    <section aria-label="Reading text" className="space-y-3 rounded-lg border border-line bg-surface p-5">
      <p className={LABEL} lang="de">
        {FORMAT_LABELS[source.format]}
      </p>
      {header.length > 0 && (
        <dl className="space-y-1 border-b border-line pb-3 text-sm" lang="de">
          {header.map(([label, value]) => (
            <div key={label} className="flex gap-2">
              <dt className="w-16 shrink-0 text-ink-2">{label}</dt>
              <dd className="min-w-0 break-words font-semibold">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {source.heading && (
        <p className="text-title" lang="de">
          {source.heading}
        </p>
      )}
      <GermanText text={source.text} tappable />
    </section>
  );
}

/** A real photo of a sign or notice. Its text is always one tap away, for anyone who cannot read the photo. */
function SignSource({ source }: { source: Extract<ExerciseSource, { kind: "sign" }> }) {
  const [isShown, setIsShown] = useState(false);
  const picture = getPicture(source.picture);
  return (
    <section aria-label="Sign" className="space-y-3">
      {picture && <PhotoFigure picture={picture} />}
      <button type="button" aria-expanded={isShown} onClick={() => setIsShown((shown) => !shown)} className={TEXT_BUTTON}>
        {isShown ? "Hide the text" : "Show the text"}
      </button>
      {isShown && (
        <div className="rounded-md border border-line bg-surface p-4">
          <GermanText text={source.text} tappable={false} />
        </div>
      )}
    </section>
  );
}

/** One exercise question with its options and, once answered, the feedback right under it. Answers lock, like the quiz. */
function ExerciseItem({ item, number, given, onAnswer }: { item: ExerciseQuestion; number: number; given: Given | undefined; onAnswer: (given: Given) => void }) {
  const question = exerciseAsQuestion(item);
  const isDone = given !== undefined;
  const picked = given?.kind === "choice" ? given.index : null;
  const result = given ? isCorrect(question, given) : null;
  const whyNot = item.kind === "choice" && result === false && picked !== null ? item.whyNot?.[picked] : undefined;
  const isTrueFalse = item.kind === "trueFalse";
  return (
    <li className="space-y-3 rounded-lg border border-line bg-surface p-5">
      <p id={`${item.id}-prompt`} className="flex gap-3 font-semibold">
        <span aria-hidden className="text-ink-2">
          {number}.
        </span>
        {isTrueFalse ? <German>{question.q}</German> : <span>{question.q}</span>}
      </p>
      <ul aria-labelledby={`${item.id}-prompt`} className={cn("grid grid-cols-1 gap-2", isTrueFalse ? "grid-cols-2" : "sm:grid-cols-2")}>
        {question.options.map((option, index) => {
          const isRight = isDone && index === question.answer;
          const isWrongPick = isDone && index === picked && index !== question.answer;
          return (
            <li key={option}>
              <button
                type="button"
                disabled={isDone}
                onClick={() => onAnswer({ kind: "choice", index })}
                className={cn(OPTION_BASE, FOCUS_RING, !isDone && OPTION_IDLE, isDone && OPTION_LOCKED, isRight && OPTION_RIGHT, isWrongPick && cn(OPTION_WRONG, "lb-wrong"))}
              >
                <German>{isTrueFalse ? option.charAt(0).toUpperCase() + option.slice(1) : option}</German>
                {isRight && <Check size={18} aria-hidden />}
                {isWrongPick && <X size={18} aria-hidden className="text-wrong" />}
              </button>
            </li>
          );
        })}
      </ul>
      {result !== null && (
        <div className="space-y-2 border-t border-line pt-3 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200">
          <p className={cn("flex flex-wrap items-center gap-2 font-bold", result ? "text-brand-ink" : "text-wrong")}>
            {result ? <CircleCheck size={20} aria-hidden /> : <CircleX size={20} aria-hidden />}
            <German>{result ? "Richtig!" : "Falsch"}</German>
            {isTrueFalse && (
              <span className="font-semibold text-ink">
                The sentence is <German>{question.options[question.answer]}</German>.
              </span>
            )}
          </p>
          <p>{question.why}</p>
          {whyNot && <p className="text-ink-2">{whyNot}</p>}
          {question.explain && <p className="text-ink-2">{question.explain}</p>}
        </div>
      )}
    </li>
  );
}

/**
 * Hören or Lesen in the exam format: the source and every question on one screen, so the text stays in view while answering.
 * Answers are saved and checked on the server like the quiz's, but they are practice: they never count towards the lesson score.
 */
export function ExerciseStep({ step, ctx }: StepProps<"exercise">) {
  const { state, dispatch, announce } = ctx;
  const answered = step.questions.filter((item) => state.answers[item.id]);
  const isDone = answered.length === step.questions.length;
  const right = step.questions.filter((item) => {
    const given = state.answers[item.id];
    return given && isCorrect(exerciseAsQuestion(item), given);
  }).length;

  function answer(item: ExerciseQuestion, given: Given) {
    dispatch({ type: "answer", questionId: item.id, given });
    const question = exerciseAsQuestion(item);
    const verdict = item.kind === "trueFalse" ? ` The sentence is ${question.options[question.answer]}.` : "";
    announce(`${isCorrect(question, given) ? "Richtig!" : "Falsch."}${verdict} ${question.why}`);
  }

  return (
    <div className="space-y-6">
      <StepHeader eyebrow={skillLabel(step.skill, step.part)} eyebrowLang="de" title={step.title} headingRef={ctx.headingRef} hint={stepHint(ctx.lesson, step)}>
        {step.intro && <RichGloss id="intro" text={step.intro} className="text-ink-2" />}
      </StepHeader>

      {step.source.kind === "listen" && <ListenSource source={step.source} ctx={ctx} isDone={isDone} />}
      {step.source.kind === "read" && <ReadSource source={step.source} />}
      {step.source.kind === "sign" && <SignSource source={step.source} />}
      {/* A reading text that is an email, letter, note or form is shown as one. No English: this is the reading test. */}
      {step.source.kind === "written" && <WrittenText written={step.source.written} showEnglish={false} nameOf={(who, name) => ctx.speakerLabel({ who, name } as Line)} lead={ctx.cast.lead} />}

      <ol aria-label="Questions" className="space-y-3">
        {step.questions.map((item, index) => (
          <ExerciseItem key={item.id} item={item} number={index + 1} given={state.answers[item.id]} onAnswer={(given) => answer(item, given)} />
        ))}
      </ol>

      {isDone && (
        <p className="rounded-md bg-brand-wash p-4 font-semibold text-brand-ink">
          You got {right} of {step.questions.length} right. This is practice, so it doesn&apos;t change your lesson score.
        </p>
      )}
    </div>
  );
}
