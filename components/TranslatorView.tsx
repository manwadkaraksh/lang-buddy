"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeftRight, ArrowUpDown, Check, Copy } from "lucide-react";
import { UmlautKeys } from "@/components/UmlautKeys";
import { ListenButton } from "@/components/ListenButton";
import { TappableText } from "@/components/TappableText";
import { TranslatedWords } from "@/components/TranslatedWords";
import { Button } from "@/components/ui/button";
import { DIRECTION_LABELS, MAX_TRANSLATE_CHARS, type Direction } from "@/lib/translator/config";
import { fetchTranslation, type TranslateOutcome } from "@/lib/translator/translate-client";

const OTHER: Record<Direction, Direction> = { "de-en": "en-de", "en-de": "de-en" };
const LANG_CODE: Record<Direction, { from: "de" | "en"; to: "de" | "en" }> = {
  "de-en": { from: "de", to: "en" },
  "en-de": { from: "en", to: "de" },
};

// The sentence is the star of the screen, so it is set larger than body text in both panes.
const SENTENCE = "text-[1.25rem] font-medium leading-snug";
// Both panes end with a row of small actions, so the two sides line up.
const PANE_FOOTER = "mt-3 flex min-h-11 items-center gap-1";

/**
 * The Translate view of the Ask tab. One card with two panes (the text on the left, the translation on the right,
 * stacked on phones) and a swap button where they meet, then "Words in this sentence" underneath, where each word
 * can be saved to the Collection.
 */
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
  const [isCopied, setIsCopied] = useState(false);
  const requestId = useRef(0);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [isCopied]);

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

  function clear() {
    requestId.current++;
    setText("");
    setIsLoading(false);
    setShown(null);
    inputRef.current?.focus();
  }

  function switchAndTranslate() {
    const next = OTHER[direction];
    setDirection(next);
    void translate(text, next);
  }

  async function copyTranslation(translation: string) {
    try {
      await navigator.clipboard.writeText(translation);
      setIsCopied(true);
    } catch {
      setIsCopied(false);
    }
  }

  const outcome = shown?.outcome;
  const { from, to } = DIRECTION_LABELS[direction];
  const code = LANG_CODE[direction];
  const other = DIRECTION_LABELS[OTHER[direction]];

  return (
    <section className="space-y-4">
      <h1 className="sr-only">Translate</h1>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void translate(text, direction);
        }}
        className="space-y-4 md:space-y-0 md:overflow-hidden md:rounded-lg md:border md:bg-surface"
      >
        <div className="relative overflow-hidden rounded-lg border bg-surface md:grid md:grid-cols-2 md:rounded-none md:border-0">
          <div className="flex min-h-52 flex-col p-5 md:border-r md:border-line md:pr-8">
            <label htmlFor="translator-input" className="text-label uppercase text-ink-2">
              {from}
            </label>
            <textarea
              id="translator-input"
              ref={inputRef}
              lang={code.from}
              value={text}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                // Ctrl or Cmd + Enter translates from the keyboard; plain Enter still adds a line.
                if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault();
                  void translate(text, direction);
                }
              }}
              maxLength={MAX_TRANSLATE_CHARS}
              rows={4}
              placeholder={direction === "de-en" ? "Paste a German sentence" : "Type an English sentence"}
              // Square, with padding between the border and the text. The negative left margin keeps the text lined up with the label.
              className={`-ml-3 mt-1 w-[calc(100%+0.75rem)] flex-1 resize-none rounded-none bg-transparent px-3 py-2 placeholder:text-base placeholder:font-normal placeholder:text-muted-foreground focus-visible:outline-none ${SENTENCE}`}
            />
            {/* Only when the learner is typing German; the tutor reads ae/oe/ue/ss as ä/ö/ü/ß either way. */}
            {direction === "de-en" && <UmlautKeys inputRef={inputRef} onValue={setText} className="mt-2" />}
            <div className={`${PANE_FOOTER} justify-between`}>
              <div className="flex items-center gap-1">
                {/* Only German is read aloud: the left pane is German when translating German to English. */}
                {direction === "de-en" && text.trim().length > 0 && (
                  <ListenButton request={{ text: text.trim() }} label="the German text" appearance="text" className="-ml-3" />
                )}
                <p className="text-sm text-ink-2">
                  {text.length} / {MAX_TRANSLATE_CHARS}
                  <span className="sr-only"> characters</span>
                </p>
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={clear} disabled={text.length === 0 && !shown}>
                Clear
              </Button>
            </div>
          </div>

          {/* Where the panes meet: beside the headings on desktop, between the two cards on phones. */}
          <div className="relative z-10 flex h-0 justify-center md:absolute md:left-1/2 md:top-7 md:h-auto md:-translate-x-1/2 md:-translate-y-1/2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={swap}
              aria-label={`Swap languages: translate from ${to} to ${from}`}
              className="-translate-y-1/2 border shadow-sm md:translate-y-0"
            >
              <ArrowUpDown aria-hidden className="md:hidden" />
              <ArrowLeftRight aria-hidden className="hidden md:block" />
            </Button>
          </div>

          <div className="flex min-h-52 flex-col bg-brand-wash p-5 md:bg-transparent md:pl-9">
            <h2 className="text-label uppercase text-ink-2">{to}</h2>
            <div aria-live="polite" aria-busy={isLoading} className="mt-3 flex-1 space-y-3">
              {isLoading && (
                <div aria-hidden className="space-y-2 motion-safe:animate-pulse">
                  <div className="h-6 w-3/4 rounded-md bg-line" />
                  <div className="h-6 w-2/3 rounded-md bg-line" />
                </div>
              )}
              {isLoading && <p className="sr-only">Translating…</p>}

              {!isLoading && !outcome && <p className="text-base font-normal text-muted-foreground">The translation appears here.</p>}

              {outcome?.status === "ready" && (
                <p lang={code.to} className={SENTENCE}>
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

            <div className={PANE_FOOTER}>
              {outcome?.status === "ready" && (
                <>
                  {/* Reads the German result; when translating German to English the German is on the left, which has its own button. */}
                  {shown?.direction === "en-de" && <ListenButton request={{ text: outcome.translation }} label="the German translation" appearance="text" />}
                  <Button type="button" variant="ghost" size="sm" onClick={() => void copyTranslation(outcome.translation)}>
                    {isCopied ? <Check aria-hidden /> : <Copy aria-hidden />} {isCopied ? "Copied" : "Copy"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="md:flex md:justify-end md:border-t md:border-line md:p-4">
          <Button type="submit" className="w-full md:w-auto md:min-w-32" disabled={isLoading || text.trim().length === 0}>
            {isLoading ? "Translating…" : "Translate"}
          </Button>
        </div>
      </form>

      {outcome?.status === "ready" && <TranslatedWords words={outcome.words} hint={outcome.hint} />}
    </section>
  );
}
