import { z } from "zod";
import { lookupResultSchema } from "@/lib/ai/lookup-schema";

/** One numbered meaning of an entry, with its context hint and example. */
export const senseSchema = z.object({
  meaning: z.string(),
  hint: z.string().nullable(),
  german: z.string(),
  english: z.string(),
  focus: z.string().nullable(),
});

/** One cell of the forms grid. */
export const inflectionSchema = z.object({ label: z.string(), value: z.string() });

/**
 * One dictionary entry: the same fields as a word lookup (without the isGermanWord flag and the single
 * example, which now comes from the first meaning), plus tags, meanings and forms.
 * The limits on how many meanings, forms and tags are in the prompt and enforced in code, not here.
 */
export const lookupEntrySchema = lookupResultSchema.omit({ isGermanWord: true, example: true }).extend({
  tags: z.array(z.string()),
  senses: z.array(senseSchema),
  inflections: z.array(inflectionSchema),
});

/**
 * What Claude returns for a dictionary search: every entry that shares the typed spelling
 * (for example essen the verb and Essen the noun). Also sent to Claude as the JSON schema.
 * The limit of three entries is in the prompt and enforced in code, not in the schema.
 */
export const lookupListSchema = z.object({
  isGermanWord: z.boolean(),
  entries: z.array(lookupEntrySchema),
});

export type LookupEntry = z.infer<typeof lookupEntrySchema>;
export type LookupListResult = z.infer<typeof lookupListSchema>;
/** The extra fields a dictionary search stores beyond a plain lookup. */
export type RichFields = Pick<LookupEntry, "tags" | "senses" | "inflections">;
