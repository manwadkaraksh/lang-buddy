"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Check, CircleCheck, CircleX, X } from "lucide-react";
import { Gloss } from "@/components/learn/GlossaryText";
import { German } from "@/components/learn/German";
import { ListenButton, PAIRED_ICON_WIDTH } from "@/components/ListenButton";
import { SayItButton, SayItPanel } from "@/components/SayIt";
import { useBoardPlayback } from "@/hooks/use-board-playback";
import { useSayIt } from "@/hooks/use-say-it";
import { lessonIdFromItemId } from "@/lib/content/lesson-id";
import { Button } from "@/components/ui/button";
import { FOCUS_RING, LABEL, OPTION_IDLE, OPTION_LOCKED, OPTION_RIGHT, OPTION_WRONG } from "@/components/learn/styles";
import { cn } from "@/lib/utils";
import { StepHeader } from "../StepHeader";
import { stepHint } from "../player-copy";
import type { StepProps } from "../player-types";

// The board code (and its handwriting font) is only fetched for lessons that have a board.
const Board = dynamic(() => import("@/components/learn/board/Board").then((module) => module.Board), {
  ssr: false,
  loading: () => <div className="aspect-[3/2] w-full rounded-lg border border-line bg-surface" aria-hidden />,
});

/** "Ich kaufe **einen** Kaffee": the part in ** ** is what this move just added. */
function Built({ text }: { text: string }) {
  return (
    <>
      {text.split("**").map((part, index) =>
        index % 2 === 1 ? (
          <strong key={index} className="font-extrabold text-brand-ink">
            {part}
          </strong>
        ) : (
          part
        ),
      )}
    </>
  );
}

/**
 * "Think it through": one German sentence built a small move at a time. Each move asks a question, answers it and says why,
 * and a "Try it yourself" move lets the learner pick the answer before it is shown. The sentence so far grows in one place.
 * Nothing here is scored or saved: it is a warm-up, not a test.
 */
export function WalkthroughStep({ step, ctx }: StepProps<"walkthrough">) {
  const [shown, setShown] = useState(1);
  const [picked, setPicked] = useState<Record<string, number>>({});
  const sayIt = useSayIt(step.finish.de, lessonIdFromItemId(step.id));
  const newest = useRef<HTMLLIElement>(null);
  const isFirstRender = useRef(true);
  const visible = step.moves.slice(0, shown);

  // A new move or answer scrolls into view, so the learner never has to hunt for what just appeared.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    newest.current?.scrollIntoView({
      block: "nearest",
      behavior: reduce ? "auto" : "smooth",
    });
  }, [shown, picked]);
  const last = visible[visible.length - 1];
  const isWaitingForPick = last.kind === "try" && picked[last.id] === undefined;
  const isFinished = shown === step.moves.length && !isWaitingForPick;
  // The sentence so far: the latest move that adds something (a "try" move adds its part once it is answered).
  // Board drawings that are in force: a "try" move draws only once it has been answered.
  const boardUpto = (step.board?.moves ?? []).filter((entry) => {
    const index = step.moves.findIndex((move) => move.id === entry.at);
    return index >= 0 && index < shown && (step.moves[index].kind === "step" || picked[entry.at] !== undefined);
  }).length;
  const playback = useBoardPlayback(boardUpto);
  const sentence = [...visible].reverse().find((move) => move.build && (move.kind === "step" || picked[move.id] !== undefined))?.build;

  function next() {
    const move = step.moves[shown];
    setShown(shown + 1);
    ctx.announce(move.kind === "step" ? `Move ${shown + 1}. ${move.ask} ${move.answer}` : `Move ${shown + 1}. Try it yourself. ${move.prompt}`);
  }

  const renderMove = (move: (typeof step.moves)[number], index: number, bare = false) => {
    const given = move.kind === "try" ? picked[move.id] : undefined;
    return (
      <li
        key={move.id}
        ref={index === visible.length - 1 ? newest : undefined}
        className={bare ? "space-y-2" : cn("lb-reply space-y-3 rounded-lg border border-line bg-surface p-5", step.board && "space-y-2 p-4")}
      >
        <p className={LABEL}>
          Move {index + 1}
          {move.kind === "try" && " · Try it yourself"}
        </p>
        {move.kind === "step" ? (
          <>
            <p className={cn("text-title", step.board && "text-lg")}>{move.ask}</p>
            <p>
              <Gloss id={`move:${move.id}:answer`} text={move.answer} />
            </p>
            {move.why && (
              <p className="text-sm text-ink-2">
                <span className="font-semibold">Why: </span>
                <Gloss id={`move:${move.id}:why`} text={move.why} />
              </p>
            )}
          </>
        ) : (
          <>
            <p className="text-title">{move.prompt}</p>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {move.options.map((option, optionIndex) => {
                const isDone = given !== undefined;
                const isRight = isDone && optionIndex === move.answer;
                const isWrongPick = isDone && optionIndex === given && optionIndex !== move.answer;
                return (
                  <li key={option}>
                    <button
                      type="button"
                      disabled={isDone}
                      onClick={() => {
                        setPicked({ ...picked, [move.id]: optionIndex });
                        ctx.announce(`${optionIndex === move.answer ? "Richtig!" : "Falsch."} ${move.explain}`);
                      }}
                      className={cn(
                        "flex min-h-11 w-full items-center justify-between gap-3 rounded-md border px-4 py-3 text-left text-base font-semibold transition-colors duration-200 ease-out motion-reduce:transition-none",
                        FOCUS_RING,
                        !isDone && OPTION_IDLE,
                        isDone && OPTION_LOCKED,
                        isRight && OPTION_RIGHT,
                        isWrongPick && cn(OPTION_WRONG, "lb-wrong"),
                      )}
                    >
                      <German>{option}</German>
                      {isRight && <Check size={18} aria-hidden />}
                      {isWrongPick && <X size={18} aria-hidden className="text-wrong" />}
                    </button>
                  </li>
                );
              })}
            </ul>
            {given !== undefined && (
              <div className="space-y-2 rounded-md border border-line p-4">
                <p className={cn("flex items-center gap-2 text-title", given === move.answer ? "text-brand-ink" : "text-wrong")}>
                  {given === move.answer ? <CircleCheck size={22} aria-hidden /> : <CircleX size={22} aria-hidden />}
                  <German>{given === move.answer ? "Richtig!" : "Falsch"}</German>
                </p>
                {given !== move.answer && move.whyNot?.[given] && (
                  <div className="space-y-1">
                    <p className={LABEL}>
                      Why not <German>{move.options[given]}</German>
                    </p>
                    <p>{move.whyNot[given]}</p>
                  </div>
                )}
                <p>
                  <Gloss id={`move:${move.id}:explain`} text={move.explain} />
                </p>
              </div>
            )}
          </>
        )}
      </li>
    );
  };
  const actions = (
    <>
  {isFinished ? (
          <div className="space-y-2">
          <section
            aria-label="The finished sentence"
            className="lb-reply flex items-center justify-between gap-3 rounded-lg border border-brand bg-brand-wash p-5"
          >
            <div className="min-w-0">
              <p className={LABEL}>Say it out loud</p>
              {/* block + margin: a tappable word's hover area reaches 0.5rem above the line and would otherwise cover the label */}
              <German className="mt-3 block text-title-lg" tappable>{step.finish.de}</German>
            </div>
            <span className="flex shrink-0">
              <ListenButton request={{ text: step.finish.de, who: step.finish.who }} label={step.finish.de} className={PAIRED_ICON_WIDTH} />
              <SayItButton sayIt={sayIt} label={step.finish.de} className={PAIRED_ICON_WIDTH} />
            </span>
          </section>
          <SayItPanel sayIt={sayIt} text={step.finish.de} />
          </div>
        ) : (
          <Button type="button" variant="outline" disabled={isWaitingForPick} onClick={next}>
            {isWaitingForPick ? "Pick an answer to go on" : "Next move"}
          </Button>
        )}
    </>
  );

  return (
    <div className={cn("space-y-6", step.board && "space-y-3")}>
      <StepHeader eyebrow="Think it through" title={step.title} headingRef={ctx.headingRef} hint={step.board ? undefined : stepHint(ctx.lesson, step)} compact={!!step.board}>
        <p className={cn("rounded-md bg-brand-wash p-4 font-semibold", step.board && "p-2 text-sm")}>
          You want to say: <span className="font-normal">{step.goal}</span>
        </p>
      </StepHeader>

      {/* Pinned while the moves scroll, on a strip of the page colour so nothing shows above it. */}
      {!step.board && (
      <div className="sticky top-0 z-10 -mx-4 bg-background px-4 pb-2 pt-2 sm:-mx-6 sm:px-6">
        <section aria-label="The sentence so far" className="rounded-lg border border-line bg-surface p-5 shadow-sm">
          <p className={LABEL}>The sentence so far</p>
          <p className="mt-1 min-h-9 text-title-lg">
            {sentence ? (
              <German>
                <Built text={sentence} />
              </German>
            ) : (
              <span className="text-ink-2">…</span>
            )}
          </p>
        </section>
      </div>
      )}

      {step.board ? (
        // With a board the whole step is one card that stays the same size: the move, the board, the sentence so far and the buttons.
        // Only their contents change, so there is nothing to scroll back to. Earlier moves fold away underneath.
        <>
          <div className="space-y-2 rounded-lg border border-line bg-surface p-3">
            <ol>{renderMove(last, visible.length - 1, true)}</ol>
            <Board board={step.board} upto={boardUpto} playback={playback} label={`Board: ${step.title}`} />
            <section aria-label="The sentence so far">
              <p className={LABEL}>The sentence so far</p>
              <p className="min-h-8 text-title">
                {sentence ? (
                  <German>
                    <Built text={sentence} />
                  </German>
                ) : (
                  <span className="text-ink-2">…</span>
                )}
              </p>
            </section>
            <div className="flex items-center gap-2">
              {shown > 1 && !isFinished && (
                <Button type="button" variant="ghost" onClick={() => setShown(shown - 1)}>
                  Back
                </Button>
              )}
              <div className="min-w-0 flex-1 [&>button]:w-full">{actions}</div>
            </div>
          </div>
          {visible.length > 1 && (
            <details className="rounded-lg border border-line bg-surface p-4">
              <summary className="min-h-11 cursor-pointer font-semibold">Earlier moves ({visible.length - 1})</summary>
              <ol className="mt-3 space-y-4">
                {visible
                  .slice(0, -1)
                  .reverse()
                  .map((move) => renderMove(move, visible.indexOf(move)))}
              </ol>
            </details>
          )}
        </>
      ) : (
        <>
          <ol className="space-y-4">{visible.map((move, index) => renderMove(move, index))}</ol>
          {actions}
        </>
      )}
    </div>
  );
}
