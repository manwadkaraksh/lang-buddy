import type { Inflection, WordEntry, WordSense } from "@/lib/words/types";

/** How much of each part of an entry we keep. Claude is asked for these limits; code enforces them. */
export const MAX_SENSES = 4;
export const MAX_INFLECTIONS = 4;
export const MAX_TAGS = 2;

type RawSense = { meaning: string; hint: string | null; german: string; english: string; focus: string | null };

/** Trims, drops meanings with no text or no example, and keeps the first few. */
export function cleanSenses(senses: RawSense[]): WordSense[] {
  return senses
    .map((s) => ({
      meaning: s.meaning.trim(),
      hint: s.hint?.trim() || null,
      german: s.german.trim(),
      english: s.english.trim(),
      focus: s.focus?.trim() || null,
    }))
    .filter((s) => s.meaning && s.german)
    .slice(0, MAX_SENSES);
}

/** Trims, drops cells with no label or value, and keeps the first few. */
export function cleanInflections(inflections: Inflection[]): Inflection[] {
  return inflections
    .map((i) => ({ label: i.label.trim(), value: i.value.trim() }))
    .filter((i) => i.label && i.value)
    .slice(0, MAX_INFLECTIONS);
}

/** Lowercase, no repeats, at most two. */
export function cleanTags(tags: string[]): string[] {
  return [...new Set(tags.map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, MAX_TAGS);
}

/**
 * The meanings to show for an entry. Entries cached before the richer shape have none, so they show
 * as a single meaning built from their headline and example until the next Dictionary search refreshes them.
 */
export function sensesFor(entry: WordEntry): WordSense[] {
  if (entry.senses.length > 0) return entry.senses;
  if (!entry.english) return [];
  return [{ meaning: entry.english, hint: null, german: entry.example, english: "", focus: null }];
}

/**
 * The forms grid for an entry. A noun without a stored grid still shows its plural.
 */
export function inflectionsFor(entry: WordEntry): Inflection[] {
  if (entry.inflections.length > 0) return entry.inflections;
  return entry.plural ? [{ label: "Plural", value: entry.plural }] : [];
}

/** The small line above the word: its part of speech and tags, such as "verb · irregular". */
export function entryLabel(entry: WordEntry): string {
  return [entry.partOfSpeech, ...entry.tags].join(" · ");
}
