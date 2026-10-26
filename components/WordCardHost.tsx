"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Drawer } from "vaul";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { WordCard, type CardState } from "@/components/WordCard";
import { useMediaQuery } from "@/hooks/use-media-query";
import { useSaveWord } from "@/hooks/use-save-word";
import { fetchLookup } from "@/lib/words/lookup-client";

type OpenWordArgs = {
  word: string;
  /** The sentence the word appears in, for context. */
  sentence: string;
  /** The tapped element: the card anchors to it and focus returns to it on close. */
  trigger: HTMLElement;
  source?: "chat" | "lesson" | "dictionary" | "translator";
  /** The lesson the word was tapped in, so a saved word is tagged with its lesson and module. */
  lessonId?: string;
};

const WordCardContext = createContext<((args: OpenWordArgs) => void) | null>(null);

/** Like `useWordCard`, but null outside a WordCardHost (the dev lesson pages have none). */
export function useOptionalWordCard() {
  return useContext(WordCardContext);
}

export function useWordCard() {
  const openWord = useContext(WordCardContext);
  if (!openWord) throw new Error("useWordCard must be used inside WordCardHost");
  return openWord;
}

/**
 * Owns the word card: looks the word up, shows it as a bottom sheet on phones or a
 * popover next to the word on desktop, and handles Save with a toast and Undo.
 */
export function WordCardHost({ children }: { children: React.ReactNode }) {
  const saved = useSavedWords();
  const { save, isSaving, saveFailed, resetSaveFailure } = useSaveWord();
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [isOpen, setIsOpen] = useState(false);
  const [card, setCard] = useState<CardState>({ status: "loading", word: "" });
  const triggerRef = useRef<HTMLElement | null>(null);
  const lastArgs = useRef<OpenWordArgs | null>(null);
  const requestId = useRef(0);

  const lookUp = useCallback(async (args: OpenWordArgs) => {
    const id = ++requestId.current;
    setCard({ status: "loading", word: args.word });
    const outcome = await fetchLookup(args.word, args.sentence);
    if (id !== requestId.current) return; // a newer tap replaced this one
    if (outcome.status === "ready") setCard({ status: "ready", word: args.word, entry: outcome.entries[0] });
    else if (outcome.status === "not_german") setCard({ status: "not_german", word: args.word });
    else setCard({ status: "error", word: args.word, message: outcome.message });
  }, []);

  const openWord = useCallback(
    (args: OpenWordArgs) => {
      lastArgs.current = args;
      triggerRef.current = args.trigger;
      resetSaveFailure();
      setIsOpen(true);
      void lookUp(args);
    },
    [lookUp, resetSaveFailure],
  );

  const close = useCallback(() => {
    requestId.current++;
    setIsOpen(false);
  }, []);

  async function handleSave() {
    if (card.status !== "ready") return;
    const isSavedNow = await save({
      entry: card.entry,
      german: card.word,
      source: lastArgs.current?.source ?? "chat",
      lessonId: lastArgs.current?.lessonId,
    });
    if (isSavedNow) close();
  }

  function returnFocus(event: Event) {
    event.preventDefault();
    const trigger = triggerRef.current;
    if (trigger?.isConnected) trigger.focus();
  }

  // By entry, not spelling, so saving essen (verb) does not mark Essen (noun) as saved.
  const isCardSaved = card.status === "ready" && saved.isEntrySaved(card.entry.id);
  const content = (
    <WordCard
      state={card}
      isSaved={isCardSaved}
      isSaving={isSaving}
      saveFailed={saveFailed}
      onSave={handleSave}
      onRetry={() => lastArgs.current && void lookUp(lastArgs.current)}
      onClose={close}
    />
  );
  const accessibleTitle = `Word card: ${card.word}`;
  const accessibleDescription = "Meaning, article, plural and an example. You can save this word to your Collection.";

  const anchorRef = useMemo(
    () => ({
      get current() {
        return triggerRef.current;
      },
    }),
    [],
  );

  return (
    <WordCardContext.Provider value={openWord}>
      {children}
      {isDesktop ? (
        <Popover.Root open={isOpen} onOpenChange={(open) => !open && close()} modal>
          <Popover.Anchor virtualRef={anchorRef} />
          <Popover.Portal>
            <Popover.Content
              side="bottom"
              align="start"
              sideOffset={8}
              collisionPadding={16}
              onCloseAutoFocus={returnFocus}
              aria-label={accessibleTitle}
              className="z-50 w-[22rem] max-w-[calc(100vw-2rem)] rounded-lg border bg-surface p-4 text-ink shadow-lg outline-none duration-200 ease-out data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95"
            >
              {content}
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>
      ) : (
        <Drawer.Root open={isOpen} onOpenChange={(open) => !open && close()}>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 z-40 bg-black/30" />
            <Drawer.Content
              onCloseAutoFocus={returnFocus}
              className="fixed inset-x-0 bottom-0 z-50 max-h-[85svh] overflow-y-auto rounded-t-sheet border bg-surface p-4 pb-8 text-ink shadow-lg outline-none"
            >
              <div aria-hidden className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-line" />
              <Drawer.Title className="sr-only">{accessibleTitle}</Drawer.Title>
              <Drawer.Description className="sr-only">{accessibleDescription}</Drawer.Description>
              {content}
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
      )}
    </WordCardContext.Provider>
  );
}
