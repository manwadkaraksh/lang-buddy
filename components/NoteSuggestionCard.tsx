"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { acceptNoteSuggestion, dismissNoteSuggestion } from "@/app/(app)/ask/actions";
import type { ChatSuggestion, SuggestionState } from "@/lib/notes/suggestion";
import { cn } from "@/lib/utils";

// Links to act on, not buttons to look at: underlined, brand-coloured, with a 44px-tall hit area.
const ACTION =
  "inline-flex min-h-11 items-center rounded-sm px-0.5 font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:opacity-50";

/**
 * A note suggestion under a tutor reply (PRD 6.1) as one quiet line of faded text.
 * - A draft: "Save this note?" with Save and Not now. Nothing is saved until the learner presses Save. They are real
 *   <button>s, styled as links: they act, they do not navigate, so keyboards and screen readers treat them as buttons.
 * - A curated note the tutor points to: the title and rule, with a link that opens it in Notes, and Not now.
 */
export function NoteSuggestionCard({
  suggestion,
  onResolved,
}: {
  suggestion: ChatSuggestion;
  onResolved: (messageId: string, state: Exclude<SuggestionState, null>) => void;
}) {
  const { messageId, note, state } = suggestion;
  const [isBusy, setIsBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function handle(action: "save" | "dismiss") {
    if (isBusy) return;
    setIsBusy(true);
    setFailed(false);
    const result = await (action === "save" ? acceptNoteSuggestion(messageId) : dismissNoteSuggestion(messageId));
    setIsBusy(false);
    if (!result.ok) {
      setFailed(true);
      return;
    }
    if (action === "save") toast("Note saved.", { description: note.title, duration: 4000 });
    onResolved(messageId, action === "save" ? "saved" : "dismissed");
  }

  if (state === "dismissed") return null;

  if (state === "saved") {
    return (
      <p className="flex flex-wrap items-center gap-x-4 px-6 text-sm text-ink-2">
        <span>Saved to Notes: {note.title}.</span>
        <Link href="/collection?view=notes&type=personal" className={cn(ACTION)}>
          Open Notes
        </Link>
      </p>
    );
  }

  return (
    <div role="group" aria-label="Note suggestion" className="px-6 text-sm text-ink-2">
      <p className="flex flex-wrap items-center gap-x-4">
        <span>
          {note.kind === "existing" ? "Covered in Notes:" : "Save this note?"} <span className="text-ink">{note.title}</span>
          {note.rule ? `: ${note.rule}` : ""}
        </span>
        <span className="flex gap-4">
          {note.kind === "existing" ? (
            <Link href={`/collection?view=notes&note=${note.noteId}`} className={ACTION}>
              Open note<span className="sr-only">: {note.title}</span>
            </Link>
          ) : (
            <button type="button" className={ACTION} disabled={isBusy} onClick={() => void handle("save")}>
              Save<span className="sr-only"> note: {note.title}</span>
            </button>
          )}
          <button type="button" className={ACTION} disabled={isBusy} onClick={() => void handle("dismiss")}>
            Not now<span className="sr-only"> for {note.title}</span>
          </button>
        </span>
      </p>
      {failed && (
        <p role="alert" className="text-ink">
          We couldn&apos;t do that. Try again.
        </p>
      )}
    </div>
  );
}
