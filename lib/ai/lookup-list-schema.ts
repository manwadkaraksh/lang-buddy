import { z } from "zod";
import { lookupResultSchema } from "@/lib/ai/lookup-schema";

/** One dictionary entry: the same fields as a word lookup, without the isGermanWord flag. */
export const lookupEntrySchema = lookupResultSchema.omit({ isGermanWord: true });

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
