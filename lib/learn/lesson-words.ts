import type { Lesson } from "@/lib/content/schema";

type LessonWord = Lesson["words"][number];

/** The part of speech the Wortschatz uses, from the lesson's own word types. */
const PART_OF_SPEECH: Record<LessonWord["pos"], string | null> = {
  noun: "noun",
  verb: "verb",
  adj: "adjective",
  adv: "adverb",
  phrase: "phrase",
  number: "numeral",
  other: null, // small function words (mir, dir, um): not worth a review card each
};

/** One row for the learner's `words` table, in the database's own column names. */
export type LessonWordRow = {
  german: string;
  lemma: string;
  article: LessonWord["article"] | null;
  plural: string | null;
  part_of_speech: string;
  english: string;
  source: "lesson";
};

/** The lesson's words as saved-word rows. Skips the small function words and any repeat of the same word and type. */
export function lessonWordRows(lesson: Lesson): LessonWordRow[] {
  const seen = new Set<string>();
  const rows: LessonWordRow[] = [];
  for (const word of lesson.words) {
    const partOfSpeech = PART_OF_SPEECH[word.pos];
    if (!partOfSpeech) continue;
    const key = `${word.de}|${partOfSpeech}`;
    if (seen.has(key)) continue;
    seen.add(key);
    rows.push({
      german: word.de,
      lemma: word.de,
      article: word.article ?? null,
      plural: word.plural ?? null,
      part_of_speech: partOfSpeech,
      english: word.en,
      source: "lesson",
    });
  }
  return rows;
}
