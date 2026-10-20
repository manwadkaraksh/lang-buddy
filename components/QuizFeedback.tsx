"use client";

import * as Popover from "@radix-ui/react-popover";
import { CircleCheck, CircleAlert } from "lucide-react";
import { Drawer } from "vaul";
import { ArticlePill } from "@/components/ArticlePill";
import { Button } from "@/components/ui/button";
import { useMediaQuery } from "@/hooks/use-media-query";
import { BLANK_MARK, type QuizQuestion } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";

const LABEL_CLASS = "text-label uppercase text-ink-2";

/** The right answer, written out the way the learner should remember it. */
function CorrectAnswer({ question }: { question: QuizQuestion }) {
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

function FeedbackBody({
  question,
  given,
  isCorrect,
  isLast,
  onContinue,
  renderTitle,
}: {
  question: QuizQuestion;
  given: string;
  isCorrect: boolean;
  isLast: boolean;
  onContinue: () => void;
  renderTitle: (children: React.ReactNode) => React.ReactNode;
}) {
  return (
    <div className="space-y-4">
      {/* Icon and words, never colour alone; a wrong answer gets a dark edge, not red. */}
      <div
        className={cn(
          "flex items-center gap-2 rounded-md px-4 py-3 text-title",
          isCorrect ? "bg-brand-wash text-brand-ink" : "border-l-[3px] border-ink bg-secondary text-ink",
        )}
      >
        {isCorrect ? <CircleCheck size={22} aria-hidden /> : <CircleAlert size={22} aria-hidden />}
        {renderTitle(isCorrect ? <span lang="de">Richtig!</span> : "Not quite")}
      </div>
      <div className="space-y-2">
        <p className={LABEL_CLASS}>{isCorrect ? "Answer" : "The answer is"}</p>
        <CorrectAnswer question={question} />
        {!isCorrect && given && (
          <p className="text-ink-2">
            You wrote{" "}
            <span lang={question.kind === "meaning" ? undefined : "de"} className="font-semibold">
              {given}
            </span>
            .
          </p>
        )}
      </div>
      <p>{question.explanation}</p>
      <Button type="button" className="w-full" onClick={onContinue}>
        {isLast ? "See results" : "Continue"}
      </Button>
    </div>
  );
}

/**
 * Feedback after an answer (PRD 9): a bottom sheet on phones, a popover under the question on desktop, so the
 * question stays visible behind it. Continue, Escape or swiping the sheet down all move on to the next question.
 * Focus lands on the sheet when it opens and the question takes it back when the next one starts.
 */
export function QuizFeedback({
  question,
  given,
  isCorrect,
  isLast,
  onContinue,
  anchorRef,
}: {
  /** Null while the learner has not answered: the sheet is closed. */
  question: QuizQuestion | null;
  given: string;
  isCorrect: boolean;
  isLast: boolean;
  onContinue: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
}) {
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const isOpen = question !== null;
  const body = (renderTitle: (children: React.ReactNode) => React.ReactNode) =>
    question && (
      <FeedbackBody
        question={question}
        given={given}
        isCorrect={isCorrect}
        isLast={isLast}
        onContinue={onContinue}
        renderTitle={renderTitle}
      />
    );

  if (isDesktop) {
    return (
      <Popover.Root open={isOpen} onOpenChange={(open) => !open && onContinue()} modal>
        <Popover.Anchor virtualRef={anchorRef as React.RefObject<HTMLElement>} />
        <Popover.Portal>
          <Popover.Content
            side="bottom"
            align="center"
            sideOffset={12}
            collisionPadding={16}
            // The question behind stays put: only Continue and Escape move on.
            onInteractOutside={(event) => event.preventDefault()}
            aria-label="Answer feedback"
            className="z-50 w-[min(34rem,calc(100vw-2rem))] rounded-lg border bg-surface p-4 text-ink shadow-lg outline-none duration-200 ease-out motion-reduce:animate-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
          >
            {body((children) => (
              <p className="font-bold">{children}</p>
            ))}
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    );
  }

  return (
    <Drawer.Root open={isOpen} onOpenChange={(open) => !open && onContinue()}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/30" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 max-h-[85svh] overflow-y-auto rounded-t-sheet border bg-surface p-4 pb-8 text-ink shadow-lg outline-none">
          <div aria-hidden className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />
          <Drawer.Description className="sr-only">Whether your answer was right, and why.</Drawer.Description>
          {body((children) => (
            <Drawer.Title className="font-bold">{children}</Drawer.Title>
          ))}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
