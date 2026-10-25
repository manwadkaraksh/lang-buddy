"use client";

import { Check, CircleAlert, CircleMinus, Loader2, Mic, Plus, RotateCcw, Square, X } from "lucide-react";
import { BetaTag, SPEAKING_BETA_NOTE } from "@/components/BetaTag";
import { ListenButton } from "@/components/ListenButton";
import { Button } from "@/components/ui/button";
import type { SayIt } from "@/hooks/use-say-it";
import { MAX_RECORDING_SECONDS } from "@/lib/speech/config";
import { speechMessage, wordsToWorkOn, type SpeechResult, type WordResult, type WordStatus } from "@/lib/speech/result";
import { cn } from "@/lib/utils";

/**
 * The microphone button, left out when the browser cannot record (speaking practice is optional everywhere). "icon" sits beside
 * Listen; "big" is the main button of the Practice session.
 */
export function SayItButton({ sayIt, label, variant = "icon", className }: { sayIt: SayIt; label: string; variant?: "icon" | "big"; className?: string }) {
  if (!sayIt.canRecord) return null;
  const isBusy = sayIt.phase === "recording" || sayIt.phase === "checking";
  if (variant === "big") {
    return (
      <Button type="button" variant="outline" size="lg" disabled={isBusy} onClick={sayIt.start} aria-label={`Say it (beta): ${label}`} className={className}>
        <Mic aria-hidden /> Say it
      </Button>
    );
  }
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={isBusy}
      onClick={sayIt.start}
      aria-label={`Say it (beta): ${label}`}
      aria-expanded={sayIt.phase !== "idle"}
      className={className}
    >
      <Mic aria-hidden />
    </Button>
  );
}

const WORD_LOOK: Record<WordStatus, { label: string; icon: typeof Check | null; className: string }> = {
  good: { label: "good", icon: null, className: "border-transparent" },
  almost: { label: "almost", icon: CircleAlert, className: "border-line bg-secondary/50" },
  work: { label: "needs work", icon: CircleAlert, className: "border-wrong bg-wrong-wash" },
  missing: { label: "missing", icon: CircleMinus, className: "border-wrong border-dashed bg-wrong-wash" },
  extra: { label: "extra word", icon: Plus, className: "border-line border-dashed" },
};

function WordChip({ word }: { word: WordResult }) {
  const look = WORD_LOOK[word.status];
  const Icon = look.icon;
  return (
    <li className={cn("inline-flex min-h-8 items-center gap-1 rounded-full border px-2 text-german", look.className)}>
      {Icon && <Icon size={14} aria-hidden />}
      <span lang="de" className="font-german">
        {word.word}
      </span>
      {word.status !== "good" && <span className="sr-only"> ({look.label})</span>}
    </li>
  );
}

function Scores({ result }: { result: SpeechResult }) {
  const isOneWord = result.words.length <= 1;
  const rows: [string, number][] = isOneWord
    ? [["Sound", result.accuracy]]
    : [
        ["Sounds", result.accuracy],
        ["Flow", result.fluency],
        ["Complete", result.completeness],
      ];
  return (
    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {rows.map(([name, value]) => (
        <div key={name} className="flex gap-1.5">
          <dt className="text-ink-2">{name}</dt>
          <dd className="font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function ResultView({ result }: { result: SpeechResult }) {
  const message = speechMessage(result);
  const toWorkOn = wordsToWorkOn(result);
  const overall = result.words.length <= 1 ? result.accuracy : result.pron;
  return (
    <div className="space-y-3">
      <div>
        <p lang="de" className="font-german text-title">
          {message.heading}
        </p>
        <p className="text-sm text-ink-2">{message.message}</p>
      </div>
      <p className="flex items-baseline gap-1">
        <span className="text-title-lg">{overall}</span>
        <span className="text-sm text-ink-2">out of 100</span>
      </p>
      <Scores result={result} />
      <ul aria-label="Your words" className="flex flex-wrap gap-1.5">
        {result.words.map((word, index) => (
          <WordChip key={`${word.word}-${index}`} word={word} />
        ))}
      </ul>
      {toWorkOn.length > 0 && (
        <div className="space-y-1">
          <p className="text-label uppercase text-ink-2">Worth another try</p>
          <ul className="flex flex-wrap gap-2">
            {toWorkOn.map((word, index) => (
              <li key={`${word.word}-${index}`}>
                <ListenButton request={{ text: word.word }} label={word.word} appearance="text" visibleLabel={word.word} className="border border-line px-3" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * The panel under a sentence while saying it: listening, checking, then the result or a plain message. Nothing here is
 * required, and it never changes lesson progress. Announced to screen readers as it changes.
 */
export function SayItPanel({ sayIt, text }: { sayIt: SayIt; text: string }) {
  if (sayIt.phase === "idle") return null;
  const announcement =
    sayIt.phase === "recording"
      ? "Listening. Say the sentence, then press Stop."
      : sayIt.phase === "checking"
        ? "Checking."
        : sayIt.phase === "done" && sayIt.result
          ? `${speechMessage(sayIt.result).heading} ${sayIt.result.words.length <= 1 ? sayIt.result.accuracy : sayIt.result.pron} out of 100.`
          : sayIt.message;
  return (
    <section aria-label={`Saying: ${text}`} className="mt-2 w-full space-y-3 rounded-md border border-line bg-surface p-4 text-left lb-reply">
      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <p className="flex items-start gap-2 text-sm text-ink-2">
        <BetaTag className="mt-0.5" />
        <span>{SPEAKING_BETA_NOTE}</span>
      </p>

      {sayIt.phase === "recording" && (
        <div className="flex flex-wrap items-center gap-3">
          <span className="relative flex size-3" aria-hidden>
            <span className="absolute inline-flex size-full rounded-full bg-wrong opacity-60 motion-safe:animate-ping" />
            <span className="relative inline-flex size-3 rounded-full bg-wrong" />
          </span>
          <p className="font-semibold">
            Listening… {sayIt.seconds}s <span className="font-normal text-ink-2">of {MAX_RECORDING_SECONDS}</span>
          </p>
          <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={sayIt.stop}>
            <Square aria-hidden className="fill-current" /> Stop
          </Button>
        </div>
      )}

      {sayIt.phase === "checking" && (
        <p className="flex items-center gap-2 font-semibold">
          <Loader2 aria-hidden className="size-4 motion-safe:animate-spin" /> Checking…
        </p>
      )}

      {sayIt.phase === "done" && sayIt.result && <ResultView result={sayIt.result} />}

      {sayIt.phase === "error" && <p>{sayIt.message}</p>}

      {(sayIt.phase === "done" || sayIt.phase === "error") && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={sayIt.start}>
            <RotateCcw aria-hidden /> Try again
          </Button>
          <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={sayIt.close}>
            <X aria-hidden /> Close
          </Button>
        </div>
      )}
    </section>
  );
}
