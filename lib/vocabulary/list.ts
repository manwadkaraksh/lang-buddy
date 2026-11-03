import "server-only";
import vocabularyJson from "@/content/a1/vocabulary.json";
import { getLesson } from "@/lib/content/load";
import type { Vocabulary, VocabularyItem } from "@/lib/content/vocabulary-schema";
import { sortRows, typeOf, type A1Row } from "@/lib/vocabulary/browse";

// The A1 word list on the server. The file is checked by `npm run content:validate`, so it is not parsed again here.
const vocabulary = vocabularyJson as Vocabulary;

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
