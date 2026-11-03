import "server-only";
import gapsJson from "@/content/a1/vocabulary-gaps.json";
import vocabularyJson from "@/content/a1/vocabulary.json";
import { getLesson } from "@/lib/content/load";
import type { Vocabulary, VocabularyGaps, VocabularyItem } from "@/lib/content/vocabulary-schema";
import type { A1Source } from "@/lib/quiz/a1-questions";
import { sortRows, typeOf, type A1Row } from "@/lib/vocabulary/browse";

// The A1 word list on the server. The files are checked by `npm run content:validate`, so they are not parsed again here.
const vocabulary = vocabularyJson as Vocabulary;
const gaps = (gapsJson as VocabularyGaps).gaps;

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

let rows: A1Row[] | undefined;

/** Every list item as a slim row, in dictionary order. Built once per server. */
export function getA1Rows(): A1Row[] {
  rows ??= sortRows(vocabulary.items.map(toRow));
  return rows;
}

/** Which Dictionary entry a list word is (its lemma and part of speech), or null for a phrase or an unknown id. */
export function a1EntryRef(id: string): VocabularyItem["entry"] | null {
  return vocabulary.items.find((item) => item.id === id)?.entry ?? null;
}

let sources: A1Source[] | undefined;

/** Every list item with its Dictionary entry and gap question, in list order (the course's words first), for the quiz. */
export function getA1Sources(): A1Source[] {
  sources ??= vocabulary.items.map((item) => {
    const entry = item.entry
      ? (vocabulary.spellings[item.spelling!]?.find((e) => e.lemma === item.entry!.lemma && e.partOfSpeech === item.entry!.partOfSpeech) ?? null)
      : null;
    return { item, entry, gap: gaps[item.id] ?? null, type: typeOf(item.entry?.partOfSpeech ?? null) };
  });
  return sources;
}
