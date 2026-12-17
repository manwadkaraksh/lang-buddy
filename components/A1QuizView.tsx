"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { recordA1Answer, startA1Quiz, type StartA1QuizResult } from "@/app/(app)/practice/a1/actions";
import { BackLink } from "@/components/BackLink";
import { FilterOptionButton } from "@/components/FilterPopover";
import { FormError } from "@/components/form-error";
import { PageContainer } from "@/components/PageContainer";
import { QuizSession, type QuizResult } from "@/components/QuizSession";
import { QuizSummary } from "@/components/QuizSummary";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import type { A1Round, A1RoundLength } from "@/lib/quiz/a1-select";
import type { QuizQuestion } from "@/lib/quiz/types";
import { THEME_LABELS, TYPE_LABELS, levelLabel, type A1Theme, type A1Type, type VocabularyLevel } from "@/lib/vocabulary/browse";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";
const CARD = "space-y-4 rounded-lg border border-line bg-surface p-5 md:p-6";
const NO_THEME = "none";

type Stage =
  | { name: "idle"; error: string | null }
  | { name: "loading" }
  | { name: "running"; questions: QuizQuestion[] }
  | { name: "summary"; results: QuizResult[]; unsavedCount: number };

const FAILURE_COPY: Record<Extract<StartA1QuizResult, { ok: false }>["reason"], string> = {
  not_ready: "The word quiz is not ready yet. Try again a little later.",
  failed: "We couldn't start the quiz. Try again.",
};

/** The round as the server takes it. */
const roundInput = (round: A1Round) =>
  round.kind === "type" ? { kind: "type", value: round.type } : round.kind === "theme" ? { kind: "theme", value: round.theme } : { kind: "mixed" };

const recordA1: (question: QuizQuestion, correct: boolean) => Promise<{ ok: boolean }> = (question, correct) =>
  question.a1 ? recordA1Answer({ itemId: question.a1.itemId, format: question.a1.format, correct }) : Promise.resolve({ ok: false });

/**
 * Practice → A1 vocabulary quiz: rounds of 10 or 20 questions on the A1 word list, open to every learner whatever their
 * lesson or Collection. Built in code (no Claude call), so a round starts at once. Words that are due come first, then
 * missed ones, then new ones. Every answer shows the word, its meaning and an example; so do the results.
 */
export function A1QuizView({
  level,
  total,
  known,
  typeCounts,
  themeCounts,
}: {
  level: VocabularyLevel;
  total: number;
  /** Null before the progress table exists (migration 0030): the quiz cannot start yet. */
  known: number | null;
  typeCounts: Record<A1Type, number>;
  themeCounts: Record<A1Theme, number>;
}) {
  const name = levelLabel(level);
  const router = useRouter();
  const [stage, setStage] = useState<Stage>({ name: "idle", error: null });
  const [round, setRound] = useState<A1Round>({ kind: "mixed" });
  const [length, setLength] = useState<A1RoundLength>(10);

  async function start() {
    setStage({ name: "loading" });
    let result: StartA1QuizResult;
    try {
      result = await startA1Quiz({ round: roundInput(round), length, level });
    } catch {
      result = { ok: false, reason: "failed" };
    }
    setStage(result.ok ? { name: "running", questions: result.questions } : { name: "idle", error: FAILURE_COPY[result.reason] });
  }

  const backToStart = () => setStage({ name: "idle", error: null });
  const roundSize = round.kind === "type" ? typeCounts[round.type] : round.kind === "theme" ? themeCounts[round.theme] : total;

  return (
    <PageContainer className="max-w-2xl space-y-6">
      <BackLink href="/practice">Practice</BackLink>
      <header className="space-y-2">
        <h1 className="font-german text-title-lg">{name} vocabulary quiz</h1>
        <p className="text-ink-2">Articles, meanings, verb forms, pronouns and phrases from the {name} word list.</p>
      </header>

      {stage.name === "running" && (
        <QuizSession
          questions={stage.questions}
          onRecord={recordA1}
          onFinish={(results, unsavedCount) => {
            setStage({ name: "summary", results, unsavedCount });
            // How many words are known has changed.
            router.refresh();
          }}
          onExit={backToStart}
        />
      )}

      {stage.name === "summary" && (
        <QuizSummary results={stage.results} unsavedCount={stage.unsavedCount} onAgain={() => void start()} onBack={() => router.push("/practice")} />
      )}

      {stage.name === "loading" && (
        <section aria-label="Picking your words" className={CARD}>
          <p role="status" className="font-semibold">
            Picking your words…
          </p>
          <div aria-hidden className="space-y-3">
            <div className="h-4 w-1/4 animate-pulse rounded-full bg-secondary motion-reduce:animate-none" />
            <div className="h-7 w-3/4 animate-pulse rounded-full bg-secondary motion-reduce:animate-none" />
          </div>
        </section>
      )}

      {stage.name === "idle" && (
        <>
          <section aria-labelledby="a1-known" className={CARD}>
            <h2 id="a1-known" className={LABEL}>
              Your {name} words
            </h2>
            {known === null ? (
              <p className="text-title">The {name} quiz is not ready yet. Try again a little later.</p>
            ) : (
              <>
                <p className="text-title">
                  You know {known.toLocaleString("en")} of {total.toLocaleString("en")} {name} words and phrases.
                </p>
                <div aria-hidden className="h-2 overflow-hidden rounded-full bg-secondary">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(known > 0 ? 2 : 0, (known / total) * 100)}%` }} />
                </div>
                <p className="text-ink-2">
                  A word counts as known once you get it right twice in a row. Words you miss come back sooner, and new words follow the order
                  of the course.
                </p>
              </>
            )}
          </section>

          {known !== null && (
            <section aria-labelledby="a1-round" className={CARD}>
              <h2 id="a1-round" className={LABEL}>
                Choose a round
              </h2>
              <fieldset>
                <legend className="mb-2 font-semibold">What to practise</legend>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <FilterOptionButton label="Everything" count={total} isSelected={round.kind === "mixed"} onClick={() => setRound({ kind: "mixed" })} />
                  {(Object.keys(TYPE_LABELS) as A1Type[]).map((type) => (
                    <FilterOptionButton
                      key={type}
                      label={TYPE_LABELS[type]}
                      count={typeCounts[type]}
                      isSelected={round.kind === "type" && round.type === type}
                      onClick={() => setRound({ kind: "type", type })}
                    />
                  ))}
                </div>
              </fieldset>
              <div className="space-y-2">
                <Label htmlFor="a1-theme" className="font-semibold">
                  Or one theme
                </Label>
                <Select
                  id="a1-theme"
                  value={round.kind === "theme" ? round.theme : NO_THEME}
                  onValueChange={(value) => setRound(value === NO_THEME ? { kind: "mixed" } : { kind: "theme", theme: value as A1Theme })}
                  options={[
                    { value: NO_THEME, label: "No theme" },
                    ...(Object.keys(THEME_LABELS) as A1Theme[]).map((theme) => ({ value: theme, label: `${THEME_LABELS[theme]} (${themeCounts[theme]})` })),
                  ]}
                />
              </div>
              <div className="space-y-2">
                <p id="a1-length" className="font-semibold">
                  How many questions
                </p>
                <SegmentedControl
                  label="How many questions"
                  options={[
                    { value: "10", label: "10 questions" },
                    { value: "20", label: "20 questions" },
                  ]}
                  value={String(length)}
                  onChange={(value) => setLength(Number(value) as A1RoundLength)}
                />
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4">
                <Button type="button" onClick={() => void start()}>
                  Start the quiz
                </Button>
                <span className="text-sm text-ink-2">
                  {Math.min(length, roundSize)} questions · about {length === 10 ? 3 : 6} minutes
                </span>
              </div>
              {stage.error && <FormError>{stage.error}</FormError>}
            </section>
          )}
        </>
      )}
    </PageContainer>
  );
}
