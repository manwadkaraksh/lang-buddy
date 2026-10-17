"use client";

import { useRef, useState } from "react";
import { ArrowLeftRight, ArrowUpDown } from "lucide-react";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import { DIRECTION_LABELS, MAX_TRANSLATE_CHARS, type Direction } from "@/lib/translator/config";
import { fetchTranslation, type TranslateOutcome } from "@/lib/translator/translate-client";

const EXAMPLES: Record<Direction, string> = {
  "de-en": "Ich gebe dem Mann das Buch.",
  "en-de": "Where is the train station?",
};

const OTHER: Record<Direction, Direction> = { "de-en": "en-de", "en-de": "de-en" };
const LANG_CODE: Record<Direction, { from: "de" | "en"; to: "de" | "en" }> = {
  "de-en": { from: "de", to: "en" },
  "en-de": { from: "en", to: "de" },
};

const panel = "flex min-h-40 flex-col rounded-lg border bg-surface p-4";

/** The Translator view of the Ask tab: a source box and a result box, with an arrow between them to swap languages. */
export function TranslatorView({
  initialText,
  initialDirection,
}: {
  initialText: string;
  initialDirection: Direction;
}) {
  const [text, setText] = useState(initialText);
  const [direction, setDirection] = useState<Direction>(initialDirection);
  const [isLoading, setIsLoading] = useState(false);
  const [shown, setShown] = useState<{ direction: Direction; outcome: TranslateOutcome } | null>(null);
  const requestId = useRef(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  async function translate(nextText: string, nextDirection: Direction) {
    const message = nextText.trim();
    if (!message || isLoading) return;
    const id = ++requestId.current;
    setIsLoading(true);
    setShown(null);
    const outcome = await fetchTranslation(message, nextDirection);
    if (id !== requestId.current) return;
    setIsLoading(false);
    setShown({ direction: nextDirection, outcome });
  }

  /** Swaps the two languages. A translation on screen becomes the new source text, as in Google Translate. */
  function swap() {
    const next = OTHER[direction];
    if (shown?.outcome.status === "ready") setText(shown.outcome.translation);
    setDirection(next);
    requestId.current++;
    setIsLoading(false);
    setShown(null);
  }

  function switchAndTranslate() {
    const next = OTHER[direction];
    setDirection(next);
    void translate(text, next);
  }

  const outcome = shown?.outcome;
  const { from, to } = DIRECTION_LABELS[direction];
  const code = LANG_CODE[direction];
  const other = DIRECTION_LABELS[OTHER[direction]];

  return (
    <section className="space-y-4">
      <div>
        <h1 className="font-german text-title-lg">Translator</h1>
        <p className="text-ink-2">Translate a sentence between German and English.</p>
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void translate(text, direction);
        }}
        className="space-y-3"
      >
        <div className="grid gap-2 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
          <div className={panel}>
            <label htmlFor="translator-input" className="text-label uppercase text-ink-2">
              {from}
            </label>
            <textarea
              id="translator-input"
              ref={inputRef}
              lang={code.from}
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={MAX_TRANSLATE_CHARS}
              rows={4}
              placeholder={direction === "de-en" ? "Paste a German sentence" : "Type an English sentence"}
              className="mt-2 w-full flex-1 resize-none rounded-md bg-transparent text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
            />
            <p className="mt-2 text-right text-sm text-ink-2">
              {text.length}/{MAX_TRANSLATE_CHARS}
              <span className="sr-only"> characters</span>
            </p>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={swap}
            aria-label={`Swap languages: translate from ${to} to ${from}`}
            className="self-center rounded-full"
          >
            <ArrowUpDown aria-hidden className="md:hidden" />
            <ArrowLeftRight aria-hidden className="hidden md:block" />
          </Button>

          <div className={panel}>
            <h2 className="text-label uppercase text-ink-2">{to}</h2>
            <div aria-live="polite" aria-busy={isLoading} className="mt-2 flex-1 space-y-3">
              {isLoading && (
                <div aria-hidden className="space-y-2 motion-safe:animate-pulse">
                  <div className="h-5 w-3/4 rounded-md bg-line" />
                  <div className="h-5 w-2/3 rounded-md bg-line" />
                </div>
              )}
              {isLoading && <p className="sr-only">Translating…</p>}

              {!isLoading && !outcome && <p className="text-ink-2">The translation appears here.</p>}

              {outcome?.status === "ready" && (
                <p lang={code.to} className={code.to === "de" ? "text-german" : undefined}>
                  {code.to === "de" ? (
                    <TappableText text={outcome.translation} source="translator" />
                  ) : (
                    outcome.translation
                  )}
                </p>
              )}

              {outcome?.status === "wrong_language" && (
                <div className="space-y-2">
                  <p>
                    That doesn&apos;t look like {from}. Did you mean to translate from {other.from}?
                  </p>
                  <Button type="button" variant="outline" onClick={switchAndTranslate}>
                    Translate from {other.from} instead
                  </Button>
                </div>
              )}

              {outcome?.status === "unusable" && (
                <p>We couldn&apos;t translate that. Check it is a sentence or a phrase and try again.</p>
              )}

              {outcome?.status === "error" && (
                <div className="space-y-2">
                  <p>{outcome.message}</p>
                  <Button type="button" variant="outline" onClick={() => void translate(text, direction)}>
                    Try again
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={isLoading || text.trim().length === 0}>
            {isLoading ? "Translating…" : `Translate to ${to}`}
          </Button>
        </div>
      </form>

      {!shown && !isLoading && text.trim() === "" && (
        <div className="space-y-3 rounded-lg border bg-surface p-4">
          <p>Try an example, or paste a sentence from class.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            lang={code.from}
            onClick={() => {
              setText(EXAMPLES[direction]);
              inputRef.current?.focus();
            }}
          >
            {EXAMPLES[direction]}
          </Button>
        </div>
      )}
    </section>
  );
}
