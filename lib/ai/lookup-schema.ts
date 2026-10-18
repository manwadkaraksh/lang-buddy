import { z } from "zod";

export const PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "preposition",
  "conjunction",
  "article",
  "numeral",
  "interjection",
  "other",
] as const;

/** What Claude returns for one word lookup. Also sent to Claude as the JSON schema (structured output). */
export const lookupResultSchema = z.object({
  isGermanWord: z.boolean(),
  lemma: z.string(),
  article: z.enum(["der", "die", "das"]).nullable(),
  plural: z.string().nullable(),
  partOfSpeech: z.enum(PARTS_OF_SPEECH),
  english: z.string(),
  forms: z.array(z.string()),
  example: z.string(),
  note: z.string().nullable(),
});

export type LookupResult = z.infer<typeof lookupResultSchema>;
