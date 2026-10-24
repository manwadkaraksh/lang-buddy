// What the browser remembers about grammar words, so the underlines fade as the learner learns. Not saved to the account.

export type GlossaryMemory = { opened: string[]; shows: Record<string, number> };

export const GLOSSARY_STORAGE_KEY = "lb-glossary";
/** A term stops being underlined once it has been on screen in this many steps, or once it has been opened. */
export const MAX_SHOWS = 3;

export const EMPTY_MEMORY: GlossaryMemory = { opened: [], shows: {} };

export function parseMemory(raw: string | null): GlossaryMemory {
  if (!raw) return EMPTY_MEMORY;
  try {
    const data = JSON.parse(raw) as Partial<GlossaryMemory>;
    const opened = Array.isArray(data.opened) ? data.opened.filter((id): id is string => typeof id === "string") : [];
    const shows: Record<string, number> = {};
    if (data.shows && typeof data.shows === "object") {
      for (const [id, count] of Object.entries(data.shows)) if (typeof count === "number") shows[id] = count;
    }
    return { opened, shows };
  } catch {
    return EMPTY_MEMORY;
  }
}

/** The terms not to underline any more. */
export function learnedTerms(memory: GlossaryMemory): Set<string> {
  const learned = new Set(memory.opened);
  for (const [id, count] of Object.entries(memory.shows)) if (count >= MAX_SHOWS) learned.add(id);
  return learned;
}

export function withShown(memory: GlossaryMemory, termIds: string[]): GlossaryMemory {
  const shows = { ...memory.shows };
  for (const id of new Set(termIds)) shows[id] = (shows[id] ?? 0) + 1;
  return { ...memory, shows };
}

export function withOpened(memory: GlossaryMemory, termId: string): GlossaryMemory {
  return memory.opened.includes(termId) ? memory : { ...memory, opened: [...memory.opened, termId] };
}

export function readMemory(): GlossaryMemory {
  try {
    return parseMemory(window.localStorage.getItem(GLOSSARY_STORAGE_KEY));
  } catch {
    return EMPTY_MEMORY;
  }
}

export function writeMemory(memory: GlossaryMemory): void {
  try {
    window.localStorage.setItem(GLOSSARY_STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // Private windows and blocked storage: the underlines simply stay.
  }
}
