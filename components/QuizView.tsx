"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startQuiz, type StartQuizResult } from "@/app/(app)/practice/actions";
import { FormError } from "@/components/form-error";
import { PageContainer } from "@/components/PageContainer";
import type { WeakTopicRow } from "@/components/FocusNext";
import { PracticeTopics } from "@/components/PracticeTopics";
import { QuizSession, type QuizResult } from "@/components/QuizSession";
import { QuizSummary } from "@/components/QuizSummary";
import { Button } from "@/components/ui/button";
import { MIN_QUIZ_WORDS, QUIZ_LENGTH } from "@/lib/quiz/config";
import { MIXED_TARGET, type PractiseTopic, type QuizTarget, type TopicAvailability } from "@/lib/quiz/targets";
import type { QuizQuestion } from "@/lib/quiz/types";

type Failure = Extract<StartQuizResult, { ok: false }>["reason"];

const FAILURE_COPY: Record<Failure, string> = {
  unauthorized: "Your session has ended. Please sign in again.",
  not_enough_words: `A quiz needs at least ${MIN_QUIZ_WORDS} matching saved words.`,
  nothing_to_quiz: "There is nothing to quiz in there yet. Notes need example sentences or a conjugation table.",
  rate_limited: "You've started a lot of quizzes this hour. Take a short break and try again.",
  busy: "We couldn't build your quiz. Try again.",
};

type Stage =
  | { name: "idle"; error: string | null }
  | { name: "loading" }
  | { name: "running"; questions: QuizQuestion[] }
  | { name: "summary"; results: QuizResult[]; unsavedCount: number };

/** A topic or note the learner arrived with (a link from a note, Today or Progress): shown first, never started on its own. */
export type LinkedTarget = { target: Exclude<QuizTarget, { kind: "mixed" }>; title: string };

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * The Practice tab: "Quiz me", practice by topic, and the quiz itself. Starting takes a few seconds (a Claude call
 * for most quizzes), so the loading state shows the shape of the first question instead of a bare spinner.
 */
export function QuizView({
  wordCount,
  dueCount,
  linked,
  weakTopics,
  availability,
}: {
  wordCount: number;
  dueCount: number;
  linked: LinkedTarget | null;
  weakTopics: WeakTopicRow[];
  availability: Record<PractiseTopic, TopicAvailability>;
}) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>({ name: "idle", error: null });
  const [lastTarget, setLastTarget] = useState<QuizTarget>(MIXED_TARGET);
  // A linked quiz is offered once; after it, Practice looks as it always does.
  const [offerLinked, setOfferLinked] = useState(linked !== null);

  async function start(target: QuizTarget) {
    setLastTarget(target);
    setOfferLinked(false);
    setStage({ name: "loading" });
    let result: StartQuizResult;
    try {
      result = await startQuiz(target);
    } catch {
      result = { ok: false, reason: "busy" };
    }
    setStage(result.ok ? { name: "running", questions: result.questions } : { name: "idle", error: FAILURE_COPY[result.reason] });
  }

  const backToStart = () => setStage({ name: "idle", error: null });
  const linkedTopic = linked?.target.kind === "topic" ? linked.target.topic : null;
  const linkedBlocked = linkedTopic ? !availability[linkedTopic].available : false;
  const hasFilledLinked = offerLinked && linked !== null;

  return (
    <PageContainer className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-german text-title-lg">Practice</h1>
        <p className="text-ink-2">Short quizzes from your words and notes.</p>
      </header>

      {stage.name === "running" && (
        <QuizSession
          questions={stage.questions}
          onFinish={(results, unsavedCount) => {
            setStage({ name: "summary", results, unsavedCount });
            // The due count on the start screen has changed.
            router.refresh();
          }}
          onExit={backToStart}
        />
      )}

      {stage.name === "summary" && (
        <QuizSummary
          results={stage.results}
          unsavedCount={stage.unsavedCount}
          onAgain={() => start(lastTarget)}
          onBack={backToStart}
        />
      )}

      {stage.name === "loading" && (
        <section aria-label="Building your quiz" className="space-y-4 rounded-lg border border-line bg-surface p-5 md:p-6">
          <p role="status" className="font-semibold">
            Writing your questions…
          </p>
          <div aria-hidden className="space-y-3">
            <div className="h-4 w-1/4 animate-pulse rounded-full bg-secondary motion-reduce:animate-none" />
            <div className="h-7 w-3/4 animate-pulse rounded-full bg-secondary motion-reduce:animate-none" />
            <div className="grid gap-3 sm:grid-cols-2">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="h-12 animate-pulse rounded-md bg-secondary motion-reduce:animate-none" />
              ))}
            </div>
          </div>
        </section>
      )}

      {stage.name === "idle" && (
        <>
          <FormError>{stage.error}</FormError>

          {hasFilledLinked && linked && (
            <section className="space-y-4 rounded-lg border border-line bg-surface p-5 md:p-6">
              <h2 className="text-title">
                {linked.target.kind === "note" ? (
                  <>
                    A quiz on <span lang="de">{linked.title}</span>
                  </>
                ) : (
                  `Practise ${linked.title}`
                )}
              </h2>
              <p className="text-ink-2">
                {linked.target.kind === "note"
                  ? "Fill in the blanks from this note's examples."
                  : availability[linked.target.topic].reason ??
                    "Short questions on just this topic. Your answers still count towards your progress."}
              </p>
              <Button type="button" disabled={linkedBlocked} onClick={() => start(linked.target)}>
                {linked.target.kind === "note" ? "Quiz me on this note" : `Quiz me on ${linked.title}`}
              </Button>
            </section>
          )}

          <section className="space-y-4 rounded-lg border border-line bg-surface p-5 md:p-6">
            {wordCount < MIN_QUIZ_WORDS ? (
              <>
                <h2 className="text-title">Save a few words first</h2>
                <p className="text-ink-2">
                  A quiz needs at least {MIN_QUIZ_WORDS} saved words. Tap any German word in a tutor reply, or look one
                  up in the Dictionary, then tap Save. You have {plural(wordCount, "word", "words")} so far.
                </p>
                <Button asChild variant="outline">
                  <Link href="/ask">Ask the tutor</Link>
                </Button>
              </>
            ) : (
              <>
                <h2 className="text-title">
                  {dueCount > 0
                    ? `${plural(dueCount, "word is", "words are")} ready for review.`
                    : "Nothing is due right now, but you can still practise."}
                </h2>
                <p className="text-ink-2">
                  {Math.min(QUIZ_LENGTH, wordCount)} questions from your {plural(wordCount, "saved word", "saved words")}.
                  Words that are due come first, then the ones you missed before.
                </p>
                <Button type="button" variant={hasFilledLinked ? "outline" : "default"} onClick={() => start(MIXED_TARGET)}>
                  Quiz me
                </Button>
              </>
            )}
          </section>

          <PracticeTopics weakTopics={weakTopics} availability={availability} onPractise={(topic) => start({ kind: "topic", topic })} />
        </>
      )}
    </PageContainer>
  );
}
