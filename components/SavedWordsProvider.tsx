"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";

type SavedWords = {
  /** True if this spelling belongs to a word the learner has saved. */
  isSaved: (form: string) => boolean;
  markSaved: (forms: string[]) => void;
  unmark: (forms: string[]) => void;
};

const SavedWordsContext = createContext<SavedWords | null>(null);

/** Holds every spelling of the learner's saved words so they can be marked wherever they appear. */
export function SavedWordsProvider({ initialForms, children }: { initialForms: string[]; children: React.ReactNode }) {
  const [forms, setForms] = useState(() => new Set(initialForms));

  const isSaved = useCallback((form: string) => forms.has(form.toLowerCase()), [forms]);
  const markSaved = useCallback(
    (added: string[]) => setForms((prev) => new Set([...prev, ...added.map((f) => f.toLowerCase())])),
    [],
  );
  const unmark = useCallback(
    (removed: string[]) =>
      setForms((prev) => {
        const next = new Set(prev);
        for (const form of removed) next.delete(form.toLowerCase());
        return next;
      }),
    [],
  );

  const value = useMemo(() => ({ isSaved, markSaved, unmark }), [isSaved, markSaved, unmark]);
  return <SavedWordsContext.Provider value={value}>{children}</SavedWordsContext.Provider>;
}

export function useSavedWords(): SavedWords {
  const context = useContext(SavedWordsContext);
  if (!context) throw new Error("useSavedWords must be used inside SavedWordsProvider");
  return context;
}
