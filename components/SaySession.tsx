"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ListenButton } from "@/components/ListenButton";
import { SayItButton, SayItPanel } from "@/components/SayIt";
import { Button } from "@/components/ui/button";
import { useSayIt } from "@/hooks/use-say-it";
import type { PracticeSentence } from "@/lib/speech/practice";
import { overallScore, speechMessageForScore, wordsToWorkOn, type SpeechResult } from "@/lib/speech/result";

const LABEL = "text-label uppercase text-ink-2";
const CARD = "space-y-4 rounded-lg border border-line bg-surface p-5 md:p-6";

/** One sentence: the German with Listen, the English, and a big Say it. Remounted for each sentence, so nothing carries over. */
function SayCard({ sentence, onResult }: { sentence: PracticeSentence; onResult: (result: SpeechResult) => void }) {
  const sayIt = useSayIt(sentence.de, sentence.lessonId);
  const result = sayIt.result;
  useEffect(() => {
    if (result) onResult(result);
    // The callback only stores the result; running again for the same result would change nothing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  return (
    <div className="space-y-4">
      <p className="text-sm text-ink-2">
        From Lesson {sentence.lessonNumber}: <span lang="de">{sentence.lessonTitle}</span>
      </p>
      <div className="flex items-start justify-between gap-2">
        <p lang="de" className="font-german text-title-lg break-words">
          {sentence.de}
        </p>
        <ListenButton request={{ text: sentence.de }} label={sentence.de} className="shrink-0 text-ink-2" />
      </div>
      <p className="text-ink-2">{sentence.en}</p>

      {sayIt.phase === "idle" &&
        (sayIt.canRecord ? (
          <SayItButton sayIt={sayIt} label={sentence.de} variant="big" />
        ) : (
          <p className="text-ink-2">Your browser can&apos;t record. You can skip this: nothing else depends on it.</p>
        ))}
      <SayItPanel sayIt={sayIt} text={sentence.de} />
    </div>
  );
}

/**
 * The Practice "Say it" session: a few sentences from finished lessons, one at a time. Each one can be listened to, said and
 * scored, or skipped. Nothing is graded against lesson progress; the scores only feed the learner's own pronunciation history.
 */
export function SaySession({ sentences, nextRound }: { sentences: PracticeSentence[]; nextRound: number }) {
  const [index, setIndex] = useState(0);
  const [results, setResults] = useState<Record<string, SpeechResult>>({});
  const [isFinished, setIsFinished] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const isFirst = useRef(true);

  const sentence = sentences[index];
  const hasResult = results[sentence.id] !== undefined;
  const isLast = index === sentences.length - 1;

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
  }, [index, isFinished]);

  function next() {
    if (isLast) setIsFinished(true);
    else setIndex(index + 1);
  }

  if (isFinished) {
    const scored = sentences.flatMap((entry) => (results[entry.id] ? [{ entry, score: overallScore(results[entry.id]) }] : []));
    const average = scored.length > 0 ? Math.round(scored.reduce((sum, item) => sum + item.score, 0) / scored.length) : null;
    const message = average === null ? null : speechMessageForScore(average);
    const toWorkOn = [...new Set(sentences.flatMap((entry) => (results[entry.id] ? wordsToWorkOn(results[entry.id]).map((word) => word.word) : [])))].slice(0, 8);
    return (
      <div className="space-y-6">
        <section className={CARD} aria-labelledby="say-done">
          <p className={LABEL}>Say it</p>
          <h2 id="say-done" ref={headingRef} tabIndex={-1} className="text-title-lg outline-none">
            {message ? <span lang="de">{message.heading}</span> : "No problem."}
          </h2>
          <p className="text-title">
            {average === null ? "You skipped them all." : `Your average was ${average} out of 100.`}
          </p>
          <p className="text-ink-2">
            {message ? message.message : "Come back when you want to say something out loud. Listening and reading count too."}
          </p>
          <ul className="divide-y divide-line">
            {sentences.map((entry) => {
              const result = results[entry.id];
              return (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-2">
                  <span lang="de" className="font-german text-german">
                    {entry.de}
                  </span>
                  <span className="shrink-0 text-sm font-semibold">{result ? `${overallScore(result)}` : <span className="font-normal text-ink-2">Skipped</span>}</span>
                </li>
              );
            })}
          </ul>
        </section>

        {toWorkOn.length > 0 && (
          <section className={CARD} aria-labelledby="say-work">
            <h2 id="say-work" className={LABEL}>
              Worth another try
            </h2>
            <ul className="flex flex-wrap gap-2">
              {toWorkOn.map((word) => (
                <li key={word}>
                  <ListenButton request={{ text: word }} label={word} appearance="text" visibleLabel={word} className="border border-line px-3" />
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg">
            <Link href="/practice">Back to Practice</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href={`/practice/say?round=${nextRound}`}>Say five more</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className={CARD} aria-labelledby="say-sentence">
        <p className={LABEL}>
          Sentence {index + 1} of {sentences.length}
        </p>
        <h2 id="say-sentence" ref={headingRef} tabIndex={-1} className="sr-only outline-none">
          Sentence {index + 1} of {sentences.length}
        </h2>
        <SayCard key={sentence.id} sentence={sentence} onResult={(result) => setResults((previous) => ({ ...previous, [sentence.id]: result }))} />
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {hasResult ? (
          <span />
        ) : (
          <Button type="button" variant="ghost" className="text-ink-2" onClick={next}>
            Skip this one
          </Button>
        )}
        <Button type="button" size="lg" disabled={!hasResult} onClick={next}>
          {isLast ? "See my results" : "Next sentence"}
        </Button>
      </div>
    </div>
  );
}
