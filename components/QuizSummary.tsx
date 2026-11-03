import Link from "next/link";
import { Check, X } from "lucide-react";
import { A1WordAnswer } from "@/components/A1WordAnswer";
import { ArticlePill } from "@/components/ArticlePill";
import { Button } from "@/components/ui/button";
import type { QuizResult } from "@/components/QuizSession";
import { groupMissed, practicableTopic, questionKey, quizTopicLabel } from "@/lib/quiz/summary";
import type { PracticeTopic, TopicAvailability } from "@/lib/quiz/targets";
import { BLANK_MARK } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";
const CARD = "rounded-lg border border-line bg-surface p-5 md:p-6";

/** The headline and one kind sentence for the round (insight first, number second). */
function wordingFor(correct: number, total: number, hasWords: boolean): { title: string; text: string } {
  const missed = total - correct;
  if (missed === 0) {
    return {
      title: total > 1 ? `Every answer right — all ${total}` : "Right!",
      text: hasWords ? "Those words will come back a little later." : "Nice work on this one.",
    };
  }
  const youMissed = `You missed ${missed}.`;
  // Note questions have no review card, so nothing "comes back"; point to the note instead.
  const comeBack = hasWords ? "They'll come back sooner in your next quizzes, and you can" : "The note they come from is worth a second look, and you can";
  if (correct / total >= 0.7) {
    return { title: `Good work — ${correct} right`, text: `${youMissed} ${comeBack} review them below right now.` };
  }
  return {
    title: `A tricky round — ${correct} right`,
    text: `${youMissed} That is what practice is for. ${comeBack} review them below right now.`,
  };
}

/** The score as a ring with the fraction and percentage inside. Decorative: the headline says the same in words. */
function ScoreRing({ correct, total }: { correct: number; total: number }) {
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  return (
    <div aria-hidden className="relative size-32 shrink-0">
      <svg viewBox="0 0 100 100" className="size-full -rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" strokeWidth="9" className="stroke-secondary" />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - correct / total)}
          className="stroke-brand"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-tight">
        <span className="text-title">
          {correct}/{total}
        </span>
        <span className="text-xs text-ink-2">{Math.round((correct / total) * 100)}%</span>
      </div>
    </div>
  );
}

/**
 * The end of a quiz, in one centred column: the score card (ring, one kind sentence, the answers and the next steps,
 * so the buttons are never below the fold), then what to look at again, grouped by topic. After an A1 word-list round
 * every word is shown with its meaning and an example (missed ones with Save to Collection), and the ones the learner
 * knew follow; the Collection's "Practice articles" buttons are left out there, since they would start a different quiz.
 */
export function QuizSummary({
  results,
  unsavedCount,
  availability,
  onPractice,
  onAgain,
  onBack,
}: {
  results: QuizResult[];
  unsavedCount: number;
  /** Left out after an A1 round: no topic buttons. */
  availability?: Record<PracticeTopic, TopicAvailability>;
  onPractice?: (topic: PracticeTopic) => void;
  onAgain: () => void;
  onBack: () => void;
}) {
  const correct = results.filter((result) => result.correct).length;
  const missed = groupMissed(results);
  const { title, text } = wordingFor(correct, results.length, results.some((r) => r.question.kind !== "note_blank"));
  const isA1 = results.some((result) => result.question.a1);
  const knew = isA1 ? [...new Map(results.filter((r) => r.correct && r.question.a1).map((r) => [r.question.a1!.itemId, r.question.a1!])).values()] : [];

  return (
    <section aria-label="Quiz results" className="space-y-6">
      <div className={cn(CARD, "space-y-5")}>
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <ScoreRing correct={correct} total={results.length} />
          <div className="min-w-0 space-y-2">
            <h2 className="text-title">
              {title}
              <span className="sr-only"> of {results.length}</span>
            </h2>
            <p className="text-ink-2">{text}</p>
          </div>
        </div>
        <ul aria-hidden className="flex flex-wrap justify-center gap-2 sm:justify-start">
          {results.map(({ question, correct: isRight }) => (
            <li
              key={question.id}
              className={cn(
                "grid size-7 place-items-center rounded-full border",
                isRight ? "border-brand bg-brand-wash text-brand-ink" : "border-wrong bg-wrong-wash text-wrong",
              )}
            >
              {isRight ? <Check size={14} /> : <X size={14} />}
            </li>
          ))}
        </ul>
        {unsavedCount > 0 && (
          <p className="text-sm text-ink-2">
            {unsavedCount === 1 ? "One answer" : `${unsavedCount} answers`} could not be saved, so{" "}
            {unsavedCount === 1 ? "it" : "they"} will not change when those words come back.
          </p>
        )}
        <div className="flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center">
          <Button type="button" onClick={onAgain}>
            Quiz me again
          </Button>
          <Button type="button" variant="secondary" onClick={onBack}>
            Back to Practice
          </Button>
          <Link
            href="/progress"
            className="inline-flex min-h-11 items-center justify-center font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring sm:ml-auto"
          >
            See your progress
          </Link>
        </div>
      </div>

      {missed.length > 0 && (
        <div className={CARD}>
          <h3 className={LABEL}>To look at again</h3>
          <div className="mt-3 divide-y divide-line">
            {missed.map(({ topic, questions }) => {
              const practice = availability && onPractice ? practicableTopic(topic, availability) : null;
              return (
                <section key={topic} aria-label={quizTopicLabel(topic)} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="font-semibold">{quizTopicLabel(topic)}</h4>
                    {practice && (
                      <Button type="button" variant="outline" size="sm" onClick={() => onPractice?.(practice)}>
                        Practice {practice.toLowerCase()}
                      </Button>
                    )}
                  </div>
                  <ul className={cn("mt-2", isA1 ? "space-y-4" : "space-y-2")}>
                    {questions.map((question) => (
                      <li key={questionKey(question)} className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        {question.a1 ? (
                          <div className="w-full">
                            <A1WordAnswer about={question.a1} look="compact" canSave />
                          </div>
                        ) : question.kind === "a1_choice" ? null : question.kind === "note_blank" ? (
                          <>
                            <span lang={question.optionsAre === "en" ? undefined : "de"} className="text-german font-semibold">
                              {question.format && question.format !== "gap" ? `${question.german ?? question.prompt}: ${question.answer}` : question.sentence.replace(BLANK_MARK, question.answer)}
                            </span>
                            <span className="text-sm text-ink-2">From the note: {question.noteTitle}</span>
                          </>
                        ) : (
                          <>
                            <span className="flex items-baseline gap-2 text-german font-semibold">
                              {question.article && <ArticlePill article={question.article} />}
                              <span lang="de">{question.lemma}</span>
                            </span>
                            <span className="text-ink-2">{question.english}</span>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </div>
      )}

      {knew.length > 0 && (
        <div className={CARD}>
          <h3 className={LABEL}>You knew these</h3>
          <ul className="mt-3 space-y-4">
            {knew.map((about) => (
              <li key={about.itemId}>
                <A1WordAnswer about={about} look="compact" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
