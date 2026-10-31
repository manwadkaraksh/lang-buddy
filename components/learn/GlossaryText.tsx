"use client";

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Button } from "@/components/ui/button";
import { FOCUS_RING } from "@/components/learn/styles";
import type { Step } from "@/lib/content/schema";
import { assignTerms, stepTextBlocks, termById, type Segment } from "@/lib/glossary/glossary";
import { toBlocks, type RichPart } from "@/lib/glossary/rich-text";
import { learnedTerms, readMemory, withOpened, withShown, writeMemory } from "@/lib/glossary/memory";
import { cn } from "@/lib/utils";

const GlossaryContext = createContext<Map<string, Segment[]> | null>(null);

/**
 * Wraps one step. It decides which grammar words in the step's explanation text become buttons: each term the first time
 * it appears in the step, and not any term the learner has opened or has already seen in a few steps (remembered in the
 * browser). Until the browser's memory is read, nothing is underlined, so the page never flickers off.
 */
export function GlossaryProvider({ step, children }: { step: Step; children: ReactNode }) {
  const [segments, setSegments] = useState<Map<string, Segment[]> | null>(null);

  // Runs once per step (the provider is keyed by the step). Deferred a tick so the first render matches the server's.
  useEffect(() => {
    const timer = setTimeout(() => {
      const memory = readMemory();
      const assigned = assignTerms(stepTextBlocks(step), learnedTerms(memory));
      setSegments(assigned);
      const shown = [...assigned.values()].flatMap((parts) => parts.flatMap((part) => (part.termId ? [part.termId] : [])));
      if (shown.length > 0) writeMemory(withShown(memory, shown));
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <GlossaryContext.Provider value={segments}>{children}</GlossaryContext.Provider>;
}

/** Explanation text in which grammar words are tappable. `id` is the block's key in `stepTextBlocks`. */
export function Gloss({ id, text }: { id: string; text: string }) {
  const segments = useContext(GlossaryContext)?.get(id);
  const parts = useMemo(() => segments ?? [], [segments]);
  if (!parts.some((part) => part.termId)) return <>{text}</>;
  return (
    <>
      {parts.map((part, index) => (part.termId ? <TermButton key={index} termId={part.termId} word={part.text} /> : part.text))}
    </>
  );
}

/**
 * Reading text with a little structure: paragraphs for new lines and a real bullet list for lines starting with "- ".
 * Grammar words stay tappable. Plain one-paragraph text renders as a single <p>, as before.
 */
export function RichGloss({ id, text, className }: { id: string; text: string; className?: string }) {
  const segments = useContext(GlossaryContext)?.get(id);
  const blocks = useMemo(() => toBlocks(segments?.length ? segments : [{ text }]), [segments, text]);
  const renderParts = (parts: RichPart[]) => parts.map((part, index) => (part.termId ? <TermButton key={index} termId={part.termId} word={part.text} /> : part.text));
  const rendered = blocks.map((block, index) =>
    block.kind === "p" ? (
      <p key={index} className={className}>{renderParts(block.parts)}</p>
    ) : (
      <ul key={index} className={cn("list-disc space-y-1 pl-5 marker:text-ink-2", className)}>
        {block.items.map((item, itemIndex) => (
          <li key={itemIndex}>{renderParts(item)}</li>
        ))}
      </ul>
    ),
  );
  return rendered.length === 1 ? rendered[0] : <div className="space-y-2">{rendered}</div>;
}

function TermButton({ termId, word }: { termId: string; word: string }) {
  const term = termById(termId);
  if (!term) return <>{word}</>;
  return (
    <Popover.Root onOpenChange={(isOpen) => isOpen && writeMemory(withOpened(readMemory(), termId))}>
      <Popover.Trigger asChild>
        <button
          type="button"
          // The same tappable-word treatment as German words: a taller hit area than the line, cancelled by a negative margin.
          className={cn(
            "-mx-0.5 -my-2 inline cursor-pointer rounded-sm px-0.5 py-2 align-baseline underline decoration-dotted decoration-ink-2 underline-offset-4 hover:bg-brand-wash",
            FOCUS_RING,
          )}
        >
          {word}
          <span className="sr-only"> (grammar word: opens a short explanation)</span>
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={8}
          collisionPadding={16}
          className="z-[70] w-[min(20rem,calc(100vw-2rem))] space-y-3 rounded-md border border-line bg-surface p-4 text-base text-foreground shadow-lg focus-visible:outline-none motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
        >
          <p className="text-label uppercase text-ink-2">Grammar word</p>
          <p className="text-title">{term.label}</p>
          <p>{term.meaning}</p>
          <div className="rounded-md bg-brand-wash p-3">
            <p lang="de" className="font-german text-german">
              {term.example.de}
            </p>
            <p className="text-sm text-ink-2">{term.example.en}</p>
          </div>
          <Popover.Close asChild>
            <Button type="button" variant="outline" size="sm" className="min-h-11">
              Got it
            </Button>
          </Popover.Close>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
