import { z } from "zod";

/** What Claude returns for a translation. Also sent to Claude as the JSON schema (structured output). */
export const translationSchema = z.object({
  status: z.enum(["ok", "wrong_language", "unusable"]),
  translation: z.string(),
});

export type TranslationResult = z.infer<typeof translationSchema>;
