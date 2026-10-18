import { z } from "zod";
import { PARTS_OF_SPEECH } from "@/lib/ai/lookup-schema";

/** One word of the German sentence worth learning. */
export const translatedWordSchema = z.object({
  lemma: z.string(),
  article: z.enum(["der", "die", "das"]).nullable(),
  plural: z.string().nullable(),
  partOfSpeech: z.enum(PARTS_OF_SPEECH),
  meaning: z.string(),
});

/**
 * What Claude returns for a translation. Also sent to Claude as the JSON schema (structured output).
 * The limit on words and the length of the hint are in the prompt and enforced in code, not in the schema.
 */
export const translationSchema = z.object({
  status: z.enum(["ok", "wrong_language", "unusable"]),
  translation: z.string(),
  words: z.array(translatedWordSchema),
  hint: z.string().nullable(),
});

export type TranslationResult = z.infer<typeof translationSchema>;
export type TranslatedWordResult = z.infer<typeof translatedWordSchema>;
