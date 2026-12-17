import "server-only";
import gapsA1 from "@/content/a1/vocabulary-gaps.json";
import vocabularyA1 from "@/content/a1/vocabulary.json";
import gapsA2 from "@/content/a2/vocabulary-gaps.json";
import vocabularyA2 from "@/content/a2/vocabulary.json";
import { getLesson } from "@/lib/content/load";
import type { Vocabulary, VocabularyGaps, VocabularyItem } from "@/lib/content/vocabulary-schema";
import type { A1Source } from "@/lib/quiz/a1-questions";
import { sortRows, typeOf, type A1Row, type VocabularyLevel } from "@/lib/vocabulary/browse";

// The word lists on the server, one per level (A1 and A2; a word is in the list of the level that first teaches it).
// The files are checked by `npm run content:validate`, so they are not parsed again here.
export const VOCABULARY_LEVELS: readonly VocabularyLevel[] = ["a1", "a2"];
export type { VocabularyLevel };

const vocabularies: Record<VocabularyLevel, Vocabulary> = { a1: vocabularyA1 as Vocabulary, a2: vocabularyA2 as Vocabulary };
const gapsOf: Record<VocabularyLevel, VocabularyGaps["gaps"]> = { a1: (gapsA1 as VocabularyGaps).gaps, a2: (gapsA2 as VocabularyGaps).gaps };

export function parseVocabularyLevel(value: unknown): VocabularyLevel {
  return value === "a2" ? "a2" : "a1";
}

function lessonLabel(lessonId: string | null): string | null {
  const lesson = lessonId ? getLesson(lessonId) : null;
  return lesson ? `Lesson ${lesson.number}` : null;
}

function toRow(item: VocabularyItem): A1Row {
  return {
    id: item.id,
    de: item.de,
    english: item.en,
    article: item.article ?? null,
    plural: item.plural ?? null,
    type: typeOf(item.entry?.partOfSpeech ?? null),
    theme: item.theme,
    lesson: lessonLabel(item.firstLesson),
    lemma: item.entry?.lemma ?? null,
    phrase: item.phrase ?? null,
  };
}

const rows: Partial<Record<VocabularyLevel, A1Row[]>> = {};

/** Every list item of a level as a slim row, in dictionary order. Built once per server. */
export function getA1Rows(level: VocabularyLevel = "a1"): A1Row[] {
  rows[level] ??= sortRows(vocabularies[level].items.map(toRow));
  return rows[level]!;
}

/** Which Dictionary entry a list word is (its lemma and part of speech), or null for a phrase or an unknown id. Ids are unique across levels. */
export function a1EntryRef(id: string): VocabularyItem["entry"] | null {
  for (const level of VOCABULARY_LEVELS) {
    const item = vocabularies[level].items.find((candidate) => candidate.id === id);
    if (item) return item.entry ?? null;
  }
  return null;
}

const sources: Partial<Record<VocabularyLevel, A1Source[]>> = {};

/** Every list item of a level with its Dictionary entry and gap question, in list order (the course's words first), for the quiz. */
export function getA1Sources(level: VocabularyLevel = "a1"): A1Source[] {
  const vocabulary = vocabularies[level];
  sources[level] ??= vocabulary.items.map((item) => {
    const entry = item.entry
      ? (vocabulary.spellings[item.spelling!]?.find((e) => e.lemma === item.entry!.lemma && e.partOfSpeech === item.entry!.partOfSpeech) ?? null)
      : null;
    return { item, entry, gap: gapsOf[level][item.id] ?? null, type: typeOf(item.entry?.partOfSpeech ?? null) };
  });
  return sources[level]!;
}

/** The level whose list has this item id, or null. */
export function levelOfItem(id: string): VocabularyLevel | null {
  return VOCABULARY_LEVELS.find((level) => vocabularies[level].items.some((item) => item.id === id)) ?? null;
}
