"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { getA1Entry } from "@/app/(app)/practice/a1/actions";
import { DictionaryEntryCard } from "@/components/DictionaryEntryCard";
import { sectionLabel } from "@/components/FilterPopover";
import { ListenButton } from "@/components/ListenButton";
import { NoteModal, NoteModalTitle } from "@/components/NoteModal";
import { TappableText } from "@/components/TappableText";
import { Button } from "@/components/ui/button";
import { THEME_LABELS, levelLabel, type A1Row, type VocabularyLevel } from "@/lib/vocabulary/browse";
import type { WordEntry } from "@/lib/words/types";

type Loaded = { status: "loading" } | { status: "ready"; entry: WordEntry } | { status: "failed" };

/**
 * An opened word or phrase of the A1 list, in the same frame as an open note. A word shows the same card as the
 * Dictionary (meanings, forms, See full conjugation, Save); it comes from the stored Dictionary, never from Claude.
 * A phrase shows its meaning, when to use it and an example.
 */
export function A1WordDialog({ level, row, onClose }: { level: VocabularyLevel; row: A1Row; onClose: () => void }) {
  const name = `${row.article ? `${row.article} ` : ""}${row.de}`;

  const header = (
    <header className="flex shrink-0 items-center gap-3 border-b border-line px-5 py-3">
      <p className="min-w-0 flex-1 text-sm text-ink-2">
        <span className="text-label uppercase">{THEME_LABELS[row.theme]}</span>
        {row.lesson && <span> · {row.lesson}</span>}
      </p>
      <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label={`Close ${row.de}`}>
        <X aria-hidden />
      </Button>
    </header>
  );

  return (
    <NoteModal tone="curated" mobile="sheet" onClose={onClose} header={header} description={`${name}: ${row.english}. From the ${levelLabel(level)} word list.`}>
      {row.type === "phrase" ? <PhraseBody row={row} /> : <WordBody row={row} name={name} />}
    </NoteModal>
  );
}

function WordBody({ row, name }: { row: A1Row; name: string }) {
  const [loaded, setLoaded] = useState<Loaded>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    void getA1Entry(row.id).then((result) => {
      if (isCurrent) setLoaded(result.ok ? { status: "ready", entry: result.entry } : { status: "failed" });
    });
    return () => {
      isCurrent = false;
    };
  }, [row.id, attempt]);

  return (
    <>
      {/* The card has its own heading; this names the dialog. */}
      <NoteModalTitle className="sr-only">{name}</NoteModalTitle>
      <div aria-live="polite" aria-busy={loaded.status === "loading"}>
        {loaded.status === "ready" && <DictionaryEntryCard entry={loaded.entry} className="rounded-none border-0" />}
        {loaded.status === "loading" && (
          <div className="space-y-3 p-5 md:p-6">
            <p className="text-ink-2">
              Opening <span lang="de">{name}</span>…
            </p>
            <div aria-hidden className="space-y-2 motion-safe:animate-pulse">
              <div className="h-5 w-1/4 rounded-md bg-line" />
              <div className="h-8 w-1/2 rounded-md bg-line" />
              <div className="h-4 w-3/4 rounded-md bg-line" />
            </div>
          </div>
        )}
        {loaded.status === "failed" && (
          <div className="space-y-3 p-5 md:p-6">
            <p>We couldn&apos;t open this word. Check your connection and try again.</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setLoaded({ status: "loading" });
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

function PhraseBody({ row }: { row: A1Row }) {
  return (
    <div className="divide-y divide-line">
      <div className="flex items-start justify-between gap-3 p-5 md:p-6">
        <div className="min-w-0 space-y-1">
          <p className={sectionLabel}>Phrase</p>
          <NoteModalTitle className="text-title-lg break-words">
            <span lang="de">{row.de}</span>
          </NoteModalTitle>
          <p className="text-title break-words">{row.english}</p>
        </div>
        <ListenButton request={{ text: row.de }} label={row.de} appearance="text" />
      </div>
      {row.phrase && (
        <>
          <section aria-label="When to use it" className="space-y-1 p-5 md:p-6">
            <h3 className={sectionLabel}>When to use it</h3>
            <p>{row.phrase.use}</p>
          </section>
          <section aria-label="Example" className="space-y-1 p-5 md:p-6">
            <h3 className={sectionLabel}>Example</h3>
            <p>
              <TappableText text={row.phrase.german} source="dictionary" />
            </p>
            <p className="text-sm text-ink-2">{row.phrase.english}</p>
          </section>
        </>
      )}
    </div>
  );
}
