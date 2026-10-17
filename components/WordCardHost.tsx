"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { toast } from "sonner";
import { Drawer } from "vaul";
import { deleteWord, saveWord } from "@/app/(app)/words/actions";
import { useSavedWords } from "@/components/SavedWordsProvider";
import { WordCard, type CardState } from "@/components/WordCard";
import { useMediaQuery } from "@/hooks/use-media-query";
import { LOOKUP_ERROR_COPY, type LookupResponse } from "@/lib/words/types";

type OpenWordArgs = {
  word: string;
  /** The sentence the word appears in, for context. */
  sentence: string;
  /** The tapped element: the card anchors to it and focus returns to it on close. */
  trigger: HTMLElement;
  source?: "chat" | "lesson" | "dictionary" | "translator";
};

const WordCardContext = createContext<((args: OpenWordArgs) => void) | null>(null);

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
  const isDesktop = useMediaQuery("(min-width: 768px)");
  const [isOpen, setIsOpen] = useState(false);
  const [card, setCard] = useState<CardState>({ status: "loading", word: "" });
  const [isSaving, setIsSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const triggerRef = useRef<HTMLElement | null>(null);
  const lastArgs = useRef<OpenWordArgs | null>(null);
  const requestId = useRef(0);

  const lookUp = useCallback(async (args: OpenWordArgs) => {
    const id = ++requestId.current;
    setCard({ status: "loading", word: args.word });
    try {
      const response = await fetch("/api/words/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: args.word, sentence: args.sentence }),
      });
      const data = (await response.json().catch(() => null)) as LookupResponse | null;
      if (id !== requestId.current) return; // a newer tap replaced this one
      if (data && "entry" in data) setCard({ status: "ready", word: args.word, entry: data.entry });
      else if (data && "notGerman" in data) setCard({ status: "not_german", word: args.word });
      else setCard({ status: "error", word: args.word, message: LOOKUP_ERROR_COPY[data && "error" in data ? data.error : "busy"] });
    } catch {
      if (id === requestId.current) {
        setCard({ status: "error", word: args.word, message: "The connection dropped. Check your internet and try again." });
      }
    }
  }, []);

  const openWord = useCallback(
    (args: OpenWordArgs) => {
      lastArgs.current = args;
      triggerRef.current = args.trigger;
      setSaveFailed(false);
      setIsOpen(true);
      void lookUp(args);
    },
    [lookUp],
  );

  const close = useCallback(() => {
    requestId.current++;
    setIsOpen(false);
  }, []);

  async function handleSave() {
    if (card.status !== "ready") return;
    const { entry, word } = card;
    setIsSaving(true);
    setSaveFailed(false);
    const result = await saveWord({ entryId: entry.id, german: word, source: lastArgs.current?.source ?? "chat" });
    setIsSaving(false);
    if (!result.ok) {
      setSaveFailed(true);
      return;
    }
    const forms = [word, entry.lemma, ...entry.forms];
    saved.markSaved(forms);
    close();
    toast("Saved", {
      description: entry.lemma,
      duration: 6000,
      action: {
        label: "Undo",
        onClick: async () => {
          const undone = await deleteWord(result.wordId);
          if (undone.ok) saved.unmark(forms);
          else toast("We couldn't undo that. You can delete the word from your Collection.");
        },
      },
    });
  }

  function returnFocus(event: Event) {
    event.preventDefault();
    const trigger = triggerRef.current;
    if (trigger?.isConnected) trigger.focus();
  }

  const isCardSaved = card.status === "ready" && (saved.isSaved(card.entry.lemma) || saved.isSaved(card.word));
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
