"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { deleteWord, saveWord } from "@/app/(app)/words/actions";
import { useSavedWords } from "@/components/SavedWordsProvider";
import type { WordEntry } from "@/lib/words/types";

type SaveArgs = {
  entry: WordEntry;
  /** The spelling the learner met the word in. */
  german: string;
  source: "chat" | "lesson" | "dictionary" | "translator";
  /** Set when the word was tapped in a lesson, so the saved word carries its lesson and module. */
  lessonId?: string;
};

/**
 * Saves a dictionary entry to the Collection with a toast and Undo. Shared by the word card
 * and the Dictionary so Save behaves the same everywhere. `save` resolves true on success.
 */
export function useSaveWord() {
  const saved = useSavedWords();
  const [isSaving, setIsSaving] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const save = useCallback(
    async ({ entry, german, source, lessonId }: SaveArgs): Promise<boolean> => {
      setIsSaving(true);
      setSaveFailed(false);
      const result = await saveWord({ entryId: entry.id, german, source, lessonId });
      setIsSaving(false);
      if (!result.ok) {
        setSaveFailed(true);
        return false;
      }

      const forms = [german, entry.lemma, ...entry.forms];
      saved.markSaved(forms, entry.id);
      toast("Saved", {
        description: entry.lemma,
        duration: 6000,
        action: {
          label: "Undo",
          onClick: async () => {
            const undone = await deleteWord(result.wordId);
            if (undone.ok) saved.unmark(forms, entry.id);
            else toast("We couldn't undo that. You can delete the word from your Collection.");
          },
        },
      });
      return true;
    },
    [saved],
  );

  const resetSaveFailure = useCallback(() => setSaveFailed(false), []);

  return { save, isSaving, saveFailed, resetSaveFailure };
}
