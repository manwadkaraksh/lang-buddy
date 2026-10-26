"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

type SavedWords = {
  /** True if this spelling belongs to a word the learner has saved. */
  isSaved: (form: string) => boolean;
  /** True if this exact dictionary entry is saved. Unlike a spelling, it tells essen (verb) from Essen (noun). */
  isEntrySaved: (entryId: string) => boolean;
  markSaved: (forms: string[], entryId?: string | null) => void;
  unmark: (forms: string[], entryId?: string | null) => void;
};

const SavedWordsContext = createContext<SavedWords | null>(null);

/** Holds every spelling and dictionary entry of the learner's saved words so they can be marked wherever they appear. */
export function SavedWordsProvider({
  initialForms,
  initialEntryIds,
  children,
}: {
  initialForms: string[];
  initialEntryIds: string[];
  children: React.ReactNode;
}) {
  const [forms, setForms] = useState(() => new Set(initialForms));
  const [entryIds, setEntryIds] = useState(() => new Set(initialEntryIds));

  const isSaved = useCallback((form: string) => forms.has(form.toLowerCase()), [forms]);
  const isEntrySaved = useCallback((entryId: string) => entryIds.has(entryId), [entryIds]);
  const markSaved = useCallback((added: string[], entryId?: string | null) => {
    setForms((prev) => new Set([...prev, ...added.map((f) => f.toLowerCase())]));
    if (entryId) setEntryIds((prev) => new Set(prev).add(entryId));
  }, []);
  const unmark = useCallback((removed: string[], entryId?: string | null) => {
    setForms((prev) => {
      const next = new Set(prev);
      for (const form of removed) next.delete(form.toLowerCase());
      return next;
    });
    if (entryId) {
      setEntryIds((prev) => {
        const next = new Set(prev);
        next.delete(entryId);
        return next;
      });
    }
  }, []);

  const value = useMemo(
    () => ({ isSaved, isEntrySaved, markSaved, unmark }),
    [isSaved, isEntrySaved, markSaved, unmark],
  );
  return <SavedWordsContext.Provider value={value}>{children}</SavedWordsContext.Provider>;
}

/** Like `useSavedWords`, but null outside a SavedWordsProvider (the dev lesson pages have none). */
export function useOptionalSavedWords(): SavedWords | null {
  return useContext(SavedWordsContext);
}

export function useSavedWords(): SavedWords {
  const context = useContext(SavedWordsContext);
  if (!context) throw new Error("useSavedWords must be used inside SavedWordsProvider");
  return context;
}
