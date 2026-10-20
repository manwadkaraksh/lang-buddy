"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startQuiz, type StartQuizResult } from "@/app/(app)/practice/actions";
import { FormError } from "@/components/form-error";
import { PageContainer } from "@/components/PageContainer";
import { QuizSession, type QuizResult } from "@/components/QuizSession";
import { QuizSummary } from "@/components/QuizSummary";
import { Button } from "@/components/ui/button";
import { MIN_QUIZ_WORDS, QUIZ_LENGTH } from "@/lib/quiz/config";
import type { QuizQuestion } from "@/lib/quiz/types";

type Failure = Extract<StartQuizResult, { ok: false }>["reason"];

const FAILURE_COPY: Record<Failure, string> = {
  unauthorized: "Your session has ended. Please sign in again.",
  not_enough_words: `A quiz needs at least ${MIN_QUIZ_WORDS} saved words.`,
  rate_limited: "You've started a lot of quizzes this hour. Take a short break and try again.",
  busy: "We couldn't build your quiz. Try again.",
};

type Stage =
  | { name: "idle"; error: string | null }
  | { name: "loading" }
  | { name: "running"; questions: QuizQuestion[] }
  | { name: "summary"; results: QuizResult[]; unsavedCount: number };

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * The Practice tab for now: "Quiz me" and the quiz itself. Starting takes a few seconds (one Claude call),
 * so the loading state shows the shape of the first question instead of a bare spinner.
 */
export function QuizView({ wordCount, dueCount }: { wordCount: number; dueCount: number }) {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>({ name: "idle", error: null });

  async function start() {
    setStage({ name: "loading" });
    let result: StartQuizResult;
    try {
      result = await startQuiz();
    } catch {
      result = { ok: false, reason: "busy" };
    }
    setStage(result.ok ? { name: "running", questions: result.questions } : { name: "idle", error: FAILURE_COPY[result.reason] });
  }

  const backToStart = () => setStage({ name: "idle", error: null });

  return (
    <PageContainer className="space-y-6">
      <header className="space-y-2">
        <h1 className="font-german text-title-lg">Practice</h1>
        <p className="text-ink-2">Short quizzes from the words you have saved.</p>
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
        <QuizSummary results={stage.results} unsavedCount={stage.unsavedCount} onAgain={start} onBack={backToStart} />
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
        <section className="space-y-4 rounded-lg border border-line bg-surface p-5 md:p-6">
          {wordCount < MIN_QUIZ_WORDS ? (
            <>
              <h2 className="text-title">Save a few words first</h2>
              <p className="text-ink-2">
                A quiz needs at least {MIN_QUIZ_WORDS} saved words. Tap any German word in a tutor reply, or look one up
                in the Dictionary, then tap Save. You have {plural(wordCount, "word", "words")} so far.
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
              <FormError>{stage.error}</FormError>
              <Button type="button" onClick={start}>
                Quiz me
              </Button>
            </>
          )}
        </section>
      )}
    </PageContainer>
  );
}
