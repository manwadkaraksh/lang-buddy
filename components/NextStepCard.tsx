import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MIN_QUIZ_WORDS } from "@/lib/quiz/config";
import type { NextStep } from "@/lib/quiz/next-step";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/**
 * Today's one filled button. The quiz is not started from here (starting costs a Claude call, so it always waits
 * for a tap on Practice); the link goes to the Quiz me card.
 */
export function NextStepCard({ step, quiet = false }: { step: NextStep; quiet?: boolean }) {
  // With a lesson waiting, the lesson holds the screen's one filled button and this card's button is outlined.
  const variant = quiet ? "outline" : "default";
  return (
    <section aria-labelledby="next-step" className="space-y-3 rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="next-step" className={LABEL}>
        Your next step
      </h2>
      {step.kind === "save-words" ? (
        <>
          <p className="text-title">Save a few words to start quizzing.</p>
          <p className="text-ink-2">
            A quiz needs at least {MIN_QUIZ_WORDS} saved words. Tap any German word in a tutor reply, or look one up in the
            Dictionary, then tap Save. You have {plural(step.wordCount, "word", "words")} so far.
          </p>
          <Button asChild variant={variant}>
            <Link href="/ask">
              Ask the tutor <ArrowRight aria-hidden />
            </Link>
          </Button>
        </>
      ) : (
        <>
          <p className="text-title">
            {step.kind === "review"
              ? `${plural(step.dueCount, "word is", "words are")} due for review.`
              : "Nothing is due right now, but you can still practice."}
          </p>
          <p className="text-ink-2">
            {step.kind === "review"
              ? `A short quiz brings them back before you forget them. This quiz covers ${step.quizLength}, and words you missed last time come first.`
              : `A short quiz of ${step.quizLength} questions keeps your words fresh.`}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button asChild variant={variant}>
              <Link href="/practice">
                Quiz me <ArrowRight aria-hidden />
              </Link>
            </Button>
            <span className="text-sm text-ink-2">About 3 minutes</span>
          </div>
        </>
      )}
    </section>
  );
}
