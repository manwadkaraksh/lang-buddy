import { z } from "zod";
import { PARTS_OF_SPEECH } from "@/lib/ai/lookup-schema";

// The A1 word list (content/a1/vocabulary.json): every word and phrase the course teaches, plus the words of the
// official Goethe A1 list that no lesson lists. Built by scripts/build-vocabulary.ts; ids are stable like lesson ids.

/** Themes for browsing and for themed quiz rounds. */
export const VOCABULARY_THEMES = [
  "people-family",
  "food-drink",
  "home",
  "time-calendar",
  "numbers-money",
  "travel-transport",
  "city-places",
  "shopping-clothes",
  "work-study",
  "body-health",
  "free-time",
  "weather-nature",
  "communication",
  "everyday-words",
] as const;

export const VocabularyTheme = z.enum(VOCABULARY_THEMES);

const Sense = z.object({
  meaning: z.string(),
  hint: z.string().nullable(),
  german: z.string(),
  english: z.string(),
  focus: z.string().nullable(),
});

/** One dictionary entry, in the same shape the Dictionary stores (see lib/ai/lookup-list-schema.ts). */
export const VocabularyEntry = z.object({
  lemma: z.string().min(1),
  article: z.enum(["der", "die", "das"]).nullable(),
  plural: z.string().nullable(),
  partOfSpeech: z.enum(PARTS_OF_SPEECH),
  english: z.string().min(1),
  forms: z.array(z.string()),
  note: z.string().nullable(),
  tags: z.array(z.string()),
  senses: z.array(Sense).min(1),
  inflections: z.array(z.object({ label: z.string(), value: z.string() })),
});

/** What a phrase carries instead of a dictionary entry. */
export const VocabularyPhrase = z.object({
  /** When to use it, in a few English words ("when you are hungry"). */
  use: z.string().min(1),
  german: z.string().min(1),
  english: z.string().min(1),
});

export const VocabularyItem = z
  .object({
    id: z.string().regex(/^w\.[a-z0-9-]+$/),
    /** As taught: "Wein", "Ich habe Hunger.", "sich anziehen". */
    de: z.string().min(1),
    kind: z.enum(["word", "phrase"]),
    /** Nouns: the article and plural the quiz treats as right. */
    article: z.enum(["der", "die", "das"]).optional(),
    plural: z.string().optional(),
    /** The meaning the quiz treats as right. */
    en: z.string().min(1),
    /** The first lesson that teaches it, or null for words only on the Goethe list. */
    firstLesson: z.string().nullable(),
    source: z.enum(["lesson", "goethe"]),
    theme: VocabularyTheme,
    /** Words: the lowercase spelling searched, and which of that spelling's entries is this word. */
    spelling: z.string().optional(),
    entry: z.object({ lemma: z.string(), partOfSpeech: z.enum(PARTS_OF_SPEECH) }).optional(),
    phrase: VocabularyPhrase.optional(),
  })
  .refine((item) => (item.kind === "word" ? !!item.entry && !!item.spelling : !!item.phrase), {
    message: "A word needs its spelling and entry; a phrase needs its phrase details",
  });

export const Vocabulary = z.object({
  /** Every entry found for each searched spelling, so the Dictionary can answer that spelling in full. */
  spellings: z.record(z.string(), z.array(VocabularyEntry)),
  items: z.array(VocabularyItem),
});

export type VocabularyItem = z.infer<typeof VocabularyItem>;
export type VocabularyEntry = z.infer<typeof VocabularyEntry>;
export type Vocabulary = z.infer<typeof Vocabulary>;

/**
 * A fill-the-gap question for one list word (content/a1/vocabulary-gaps.json), written once by a Haiku batch
 * (scripts/build-vocabulary-gaps.ts) and checked in code: a new A1 sentence with one gap, three wrong options that fit
 * the grammar but not the meaning, and why each is wrong.
 */
export const VocabularyGap = z.object({
  /** German, with "___" exactly once where the answer goes. */
  sentence: z.string().min(1),
  english: z.string().min(1),
  answer: z.string().min(1),
  wrong: z.array(z.object({ option: z.string().min(1), whyNot: z.string().min(1) })).length(3),
  explanation: z.string().min(1),
  /** Set once a second Haiku pass has found that only the answer fits (npm run vocab:gaps -- check). */
  isChecked: z.boolean().optional(),
});

export const VocabularyGaps = z.object({ gaps: z.record(z.string(), VocabularyGap) });

export type VocabularyGap = z.infer<typeof VocabularyGap>;
export type VocabularyGaps = z.infer<typeof VocabularyGaps>;
