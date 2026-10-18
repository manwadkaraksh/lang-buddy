"use client";

import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { acceptNoteSuggestion, dismissNoteSuggestion } from "@/app/(app)/ask/actions";
import { Button } from "@/components/ui/button";
import type { ChatSuggestion, SuggestionState } from "@/lib/notes/suggestion";

/**
 * "Save this note?" under a tutor reply (PRD 6.1). Nothing is saved until the learner presses Save.
 * Save is outlined, not filled: the filled button on this screen is Send.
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
    if (action === "save") toast("Saved to My notes", { description: note.title, duration: 4000 });
    onResolved(messageId, action === "save" ? "saved" : "dismissed");
  }

  if (state === "dismissed") return null;

  if (state === "saved") {
    return (
      <div className="flex max-w-[85%] flex-wrap items-center gap-x-3 rounded-lg border bg-surface px-4 py-3">
        <p className="flex items-center gap-2">
          <Check aria-hidden className="size-4" /> Saved to My notes: {note.title}
        </p>
        <Link
          href="/collection?view=notes&tab=mine"
          className="flex min-h-11 items-center text-senf-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        >
          Open My notes
        </Link>
      </div>
    );
  }

  return (
    <section aria-label="Note suggestion" className="max-w-[85%] space-y-3 rounded-lg border bg-senf-wash p-4">
      <div className="space-y-1">
        <h2 className="text-label uppercase text-ink-2">
          {note.kind === "existing" ? "Add this Grammar Guide note to My notes?" : "Save this note?"}
        </h2>
        <p className="font-semibold">{note.title}</p>
        <p>{note.rule}</p>
        {note.kind === "draft" && note.examples.length > 0 && (
          <ul className="space-y-1 pt-1">
            {note.examples.map((example, index) => (
              <li key={index}>
                <span lang="de" className="font-german">
                  {example.german}
                </span>
                {example.english && <span className="text-ink-2"> · {example.english}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {failed && (
        <p role="alert" className="text-sm">
          We couldn&apos;t do that. Try again.
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" disabled={isBusy} onClick={() => void handle("save")}>
          Save<span className="sr-only"> note: {note.title}</span>
        </Button>
        <Button type="button" variant="ghost" disabled={isBusy} onClick={() => void handle("dismiss")}>
          Not now<span className="sr-only"> for {note.title}</span>
        </Button>
      </div>
    </section>
  );
}
