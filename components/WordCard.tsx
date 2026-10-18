import { Check, Volume2, X } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { Button } from "@/components/ui/button";
import type { WordEntry } from "@/lib/words/types";

export type CardState =
  | { status: "loading"; word: string }
  | { status: "ready"; word: string; entry: WordEntry }
  | { status: "not_german"; word: string }
  | { status: "error"; word: string; message: string };

/** The contents of the word card (shown in a sheet on phones, a popover on desktop). */
export function WordCard({
  state,
  isSaved,
  isSaving,
  saveFailed,
  onSave,
  onRetry,
  onClose,
}: {
  state: CardState;
  isSaved: boolean;
  isSaving: boolean;
  saveFailed: boolean;
  onSave: () => void;
  onRetry: () => void;
  onClose: () => void;
}) {
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          {state.status === "ready" ? (
            <>
              <p className="text-label uppercase text-ink-2">{state.entry.partOfSpeech}</p>
              <p lang="de" className="font-german text-title-lg break-words">
                {state.entry.article && <ArticlePill article={state.entry.article} className="mr-2 align-middle" />}
                {state.entry.lemma}
              </p>
              {state.entry.plural && (
                <p lang="de" className="font-german text-german text-ink-2">
                  <span className="sr-only">Plural: </span>
                  <ArticlePill article="die" className="mr-2" />
                  {state.entry.plural}
                </p>
              )}
            </>
          ) : (
            <p lang="de" className="font-german text-title-lg break-words">
              {state.word}
            </p>
          )}
        </div>
        <Button type="button" variant="ghost" size="icon" onClick={onClose} aria-label="Close">
          <X aria-hidden />
        </Button>
      </div>

      {state.status === "loading" && (
        <p role="status" className="text-ink-2 motion-safe:animate-pulse">
          Looking this word up…
        </p>
      )}

      {state.status === "not_german" && (
        <p>That doesn&apos;t look like a German word, so there is nothing to save.</p>
      )}

      {state.status === "error" && (
        <div className="space-y-2">
          <p>{state.message}</p>
          <Button type="button" variant="outline" onClick={onRetry}>
            Try again
          </Button>
        </div>
      )}

      {state.status === "ready" && (
        <>
          <p>{state.entry.english}</p>
          <div className="rounded-md bg-brand-wash p-3">
            <p className="text-label uppercase text-ink-2">Example</p>
            <p lang="de" className="font-german text-german">
              {state.entry.example}
            </p>
          </div>
          {state.entry.note && <p className="text-sm text-ink-2">{state.entry.note}</p>}
          {saveFailed && <p role="alert">We couldn&apos;t save that word. Try again.</p>}
          <div className="flex flex-wrap items-center gap-2">
            {isSaved ? (
              <Button type="button" variant="outline" disabled>
                <Check aria-hidden /> Saved
              </Button>
            ) : (
              <Button type="button" onClick={onSave} disabled={isSaving}>
                {isSaving ? "Saving…" : "Save to Collection"}
              </Button>
            )}
            {/* Audio arrives in Milestone 5 (8.10). */}
            <Button type="button" variant="outline" disabled aria-label="Play pronunciation (coming soon)">
              <Volume2 aria-hidden /> Play
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
