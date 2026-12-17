"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { startQuiz, type StartQuizResult } from "@/app/(app)/practice/actions";
import { BetaTag, SPEAKING_BETA_NOTE } from "@/components/BetaTag";
import { FocusNext, type WeakTopicRow } from "@/components/FocusNext";
import { FormError } from "@/components/form-error";
import { PageContainer } from "@/components/PageContainer";
import { PracticeTopics } from "@/components/PracticeTopics";
import { QuizSession, type QuizResult } from "@/components/QuizSession";
import { QuizSummary } from "@/components/QuizSummary";
import { Button } from "@/components/ui/button";
import { RESTING_COPY } from "@/lib/ai/resting-copy";
import { MIN_QUIZ_WORDS, QUIZ_LENGTH } from "@/lib/quiz/config";
import { isPracticeTopic, MIXED_TARGET, type PracticeTopic, type QuizTarget, type TopicAvailability } from "@/lib/quiz/targets";
import type { QuizQuestion } from "@/lib/quiz/types";
import { topicName } from "@/lib/notes/config";

type Failure = Extract<StartQuizResult, { ok: false }>["reason"];

const FAILURE_COPY: Record<Failure, string> = {
  unauthorized: "Your session has ended. Please sign in again.",
  not_enough_words: `A quiz needs at least ${MIN_QUIZ_WORDS} matching saved words.`,
  nothing_to_quiz: "There is nothing to quiz in there yet. Notes need example sentences or a conjugation table.",
  rate_limited: "You've started a lot of quizzes this hour. Take a short break and try again.",
  resting: RESTING_COPY,
  busy: "We couldn't build your quiz. Try again.",
};

type Stage =
  | { name: "idle"; error: string | null }
  | { name: "loading" }
  | { name: "running"; questions: QuizQuestion[] }
  | { name: "summary"; results: QuizResult[]; unsavedCount: number };

/** A topic or note the learner arrived with (a link from a note, Today or Progress): shown first, never started on its own. */
export type LinkedTarget = { target: Exclude<QuizTarget, { kind: "mixed" }>; title: string };

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";
const CARD = "space-y-4 rounded-lg border border-line bg-surface p-5 md:p-6";
const LINK =
  "inline-flex min-h-11 items-center -my-2 font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

/**
 * The Practice tab: "Quiz me", practice by topic, and the quiz itself. Starting takes a few seconds (a Claude call
 * for most quizzes), so the loading state shows the shape of the first question instead of a bare spinner.
 * The start screen has two columns from lg: the cards on the left and Focus next on the right. On a phone Focus
 * next comes right after Quiz me, because it is the most personal suggestion on the page.
 */
export function QuizView({
  wordCount,
  dueCount,
  linked,
  sayLessonCount,
  a1WordCount,
  a2WordCount,
  a2KnownCount,
  a1KnownCount,
  weakTopics,
  availability,
}: {
  wordCount: number;
  dueCount: number;
  linked: LinkedTarget | null;
  /** How many lessons are finished: "Say it" needs at least one, since it uses their sentences. */
  sayLessonCount: number;
  /** How many words and phrases the A1 word list has. */
  a1WordCount: number;
  /** The same for the A2 list (new words since A1). */
  a2WordCount: number;
  a2KnownCount: number | null;
  /** How many of them the learner knows from the A1 quiz; null before the quiz can run. */
  a1KnownCount: number | null;
  weakTopics: WeakTopicRow[];
  availability: Record<PracticeTopic, TopicAvailability>;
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
  const hasFocus = weakTopics.some(({ topic }) => isPracticeTopic(topic) || (topic === "Pronunciation" && sayLessonCount > 0));

  return (
    // The start screen is wide (two columns); the quiz, its loading state and the results are one narrow centred column,
    // title included, so everything lines up.
    <PageContainer className={`space-y-6 ${stage.name === "idle" ? "max-w-6xl" : "max-w-2xl"}`}>
      <header className="space-y-2">
        <h1 className="font-german text-title-lg">Practice</h1>
        <p className="text-ink-2">Short quizzes from your words and notes.</p>
      </header>

      {stage.name === "running" && (
        <div>
          <QuizSession
            questions={stage.questions}
            onFinish={(results, unsavedCount) => {
              setStage({ name: "summary", results, unsavedCount });
              // The due count on the start screen has changed.
              router.refresh();
            }}
            onExit={backToStart}
          />
        </div>
      )}

      {stage.name === "summary" && (
        <QuizSummary
          results={stage.results}
          unsavedCount={stage.unsavedCount}
          availability={availability}
          onPractice={(topic) => start({ kind: "topic", topic })}
          onAgain={() => start(lastTarget)}
          onBack={backToStart}
        />
      )}

      {stage.name === "loading" && (
        <section aria-label="Building your quiz" className={CARD}>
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

          {/* DOM order is the phone order. The aside is pinned to the right column from lg and spans the rows beside it. */}
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
            {hasFilledLinked && linked && (
              <section className={`${CARD} lg:col-start-1`}>
                <h2 className="text-title">
                  {linked.target.kind === "note" ? (
                    <>
                      A quiz on <span lang="de">{linked.title}</span>
                    </>
                  ) : (
                    `Practice ${linked.title}`
                  )}
                </h2>
                <p className="text-ink-2">
                  {linked.target.kind === "note"
                    ? "Questions on this note's topic, in new sentences and situations."
                    : availability[linked.target.topic].reason ??
                      "Short questions on just this topic. Your answers still count towards your progress."}
                </p>
                {linked.target.kind === "topic" && availability[linked.target.topic].noteTitles?.length ? (
                  <div className="space-y-1">
                    <p className={LABEL}>Built on your notes</p>
                    <ul className="list-disc space-y-0.5 pl-5 text-ink-2">
                      {availability[linked.target.topic].noteTitles?.map((title) => (
                        <li key={title}>{title}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <Button type="button" disabled={linkedBlocked} onClick={() => start(linked.target)}>
                  {linked.target.kind === "note" ? "Quiz me on this note" : `Quiz me on ${linked.title}`}
                </Button>
              </section>
            )}

            <section aria-labelledby="review-words" className={`${CARD} lg:col-start-1`}>
              <h2 id="review-words" className={LABEL}>
                Review your words
              </h2>
              {wordCount < MIN_QUIZ_WORDS ? (
                <>
                  <p className="text-title">Save a few words first.</p>
                  <p className="text-ink-2">
                    A quiz needs at least {MIN_QUIZ_WORDS} saved words. Tap any German word in a tutor reply, or look
                    one up in the Dictionary, then tap Save. You have {plural(wordCount, "word", "words")} so far.
                  </p>
                  <Button asChild variant="outline">
                    <Link href="/ask">Ask the tutor</Link>
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-title">
                    {dueCount > 0
                      ? `${plural(dueCount, "word is", "words are")} due for review.`
                      : "Nothing is due right now, but you can still practice."}
                  </p>
                  <p className="text-ink-2">
                    This quiz covers {Math.min(QUIZ_LENGTH, wordCount)} of your {plural(wordCount, "saved word", "saved words")}.
                    Words that are due come first, then the ones you missed before.
                  </p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                    <Button type="button" variant={hasFilledLinked ? "outline" : "default"} onClick={() => start(MIXED_TARGET)}>
                      Quiz me
                    </Button>
                    <span className="text-sm text-ink-2">About 3 minutes</span>
                  </div>
                </>
              )}
            </section>

            <section aria-labelledby="a1-words" className={`${CARD} lg:col-start-1`}>
              <h2 id="a1-words" className={LABEL}>
                A1 words
              </h2>
              <p className="text-title">Every word you need for A1, from A to Z.</p>
              <p className="text-ink-2">
                {a1KnownCount
                  ? `You know ${a1KnownCount.toLocaleString("en")} of the ${a1WordCount.toLocaleString("en")} A1 words and phrases. `
                  : `All ${a1WordCount.toLocaleString("en")} words and phrases of the A1 level, with their meaning and an example. `}
                Open to you whichever lesson you are on.
              </p>
              <div className="flex flex-wrap gap-3">
                {a1KnownCount !== null && (
                  <Button asChild variant="outline">
                    <Link href="/practice/a1/quiz">Quiz me on A1 words</Link>
                  </Button>
                )}
                <Button asChild variant="outline">
                  <Link href="/practice/a1">Browse the A1 word list</Link>
                </Button>
              </div>
            </section>

            <section aria-labelledby="a2-words" className={`${CARD} lg:col-start-1`}>
              <h2 id="a2-words" className={LABEL}>
                A2 words
              </h2>
              <p className="text-title">The new words of A2, from A to Z.</p>
              <p className="text-ink-2">
                {a2KnownCount
                  ? `You know ${a2KnownCount.toLocaleString("en")} of the ${a2WordCount.toLocaleString("en")} A2 words and phrases. `
                  : `All ${a2WordCount.toLocaleString("en")} words and phrases of the A2 level, with their meaning and an example. `}
                The words A1 already taught are in the A1 list. Open to you whichever lesson you are on.
              </p>
              <div className="flex flex-wrap gap-3">
                {a2KnownCount !== null && (
                  <Button asChild variant="outline">
                    <Link href="/practice/a2/quiz">Quiz me on A2 words</Link>
                  </Button>
                )}
                <Button asChild variant="outline">
                  <Link href="/practice/a2">Browse the A2 word list</Link>
                </Button>
              </div>
            </section>

            <section aria-labelledby="say-it" className={`${CARD} lg:col-start-1`}>
              <h2 id="say-it" className={`${LABEL} flex items-center gap-2`}>
                Say it <BetaTag />
              </h2>
              <p className="text-title">Say sentences from your lessons.</p>
              <p className="text-ink-2">
                {sayLessonCount > 0
                  ? "Five sentences from lessons you have finished. Say each one and see which words need another try."
                  : "Finish a lesson first, and its sentences will be here to say out loud."}
              </p>
              {sayLessonCount > 0 && <p className="text-sm text-ink-2">{SPEAKING_BETA_NOTE}</p>}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <Button asChild variant="outline">
                  <Link href={sayLessonCount > 0 ? "/practice/say" : "/learn"}>{sayLessonCount > 0 ? "Say it" : "Go to Learn"}</Link>
                </Button>
                {sayLessonCount > 0 && <span className="text-sm text-ink-2">Optional. Uses your microphone.</span>}
              </div>
            </section>

            <aside
              aria-label="Suggestions"
              className={`lg:col-start-2 lg:row-start-1 ${hasFilledLinked ? "lg:row-span-5" : "lg:row-span-4"}`}
            >
              {hasFocus ? (
                <FocusNext
                  weakTopics={weakTopics}
                  availability={availability}
                  speakingHref={sayLessonCount > 0 ? "/practice/say" : undefined}
                  action={(topic) => (
                    <Button type="button" variant="outline" size="sm" onClick={() => start({ kind: "topic", topic })}>
                      Practice<span className="sr-only"> {topicName(topic)}</span>
                    </Button>
                  )}
                  footer={<Link href="/progress" className={LINK}>See your progress</Link>}
                />
              ) : (
                <section aria-labelledby="focus-hint" className={CARD}>
                  <h2 id="focus-hint" className={LABEL}>
                    Focus next
                  </h2>
                  <p className="text-ink-2">Topics that need more practice show up here as you take quizzes.</p>
                  <div className="border-t border-line pt-3">
                    <Link href="/progress" className={LINK}>
                      See your progress
                    </Link>
                  </div>
                </section>
              )}
            </aside>

            <div className="lg:col-start-1">
              <PracticeTopics availability={availability} onPractice={(topic) => start({ kind: "topic", topic })} />
            </div>
          </div>
        </>
      )}
    </PageContainer>
  );
}
