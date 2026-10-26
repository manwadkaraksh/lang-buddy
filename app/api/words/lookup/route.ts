import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { ClaudeRestingError, assertClaudeAvailable } from "@/lib/ai/budget";
import { LookupFailedError, lookupWord, lookupWordEntries } from "@/lib/ai/lookup-word";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { LOOKUPS_PER_HOUR, MAX_CONTEXT_CHARS, MAX_WORD_CHARS } from "@/lib/words/config";
import {
  countLookupsLastHour,
  findEntriesByForm,
  findFormMatches,
  findFormMatchesMany,
  storeEntry,
  storeSearchResults,
} from "@/lib/words/dictionary";
import { isSingleWord } from "@/lib/words/dictionary-search";
import { resolveLookup, resolveSearch } from "@/lib/words/resolve-lookup";
import type { LookupErrorKind, LookupResponse } from "@/lib/words/types";

const bodySchema = z.object({
  word: z.string().trim().min(1).max(MAX_WORD_CHARS).refine(isSingleWord),
  sentence: z.string().trim().max(MAX_CONTEXT_CHARS).default(""),
});

function respond(body: LookupResponse, status = 200) {
  return Response.json(body, { status });
}

function fail(error: LookupErrorKind, status: number) {
  return respond({ error }, status);
}

/**
 * POST /api/words/lookup. Cache first; Claude (Haiku) only on a miss, and the
 * answer is cached for every learner. The user id comes from the session.
 *
 * With a sentence (a tapped word) it returns the one entry that fits the sentence.
 * Without one (a dictionary search) it returns every entry that shares the spelling.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("unauthorized", 401);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("invalid", 400);
  const { word, sentence } = parsed.data;

  // Only a real Claude call counts towards the hourly limit.
  async function assertUnderLimit(userId: string) {
    await assertClaudeAvailable();
    if ((await countLookupsLastHour(userId)) >= LOOKUPS_PER_HOUR) throw new RateLimitedError();
  }

  try {
    const { data: profile } = await supabase.from("profiles").select("level").eq("id", user.id).maybeSingle();
    const level = profile?.level ?? "A1";

    if (sentence === "") {
      const searched = await resolveSearch(word, {
        findCached: findFormMatches,
        findCachedMany: findFormMatchesMany,
        askClaude: async (w, options) => {
          await assertUnderLimit(user.id);
          return lookupWordEntries({ word: w, level, mayUseStandIns: options?.mayUseStandIns });
        },
        store: (results, w) => storeSearchResults(results, w, user.id),
      });
      return "notGerman" in searched ? respond({ notGerman: true }) : respond({ entries: searched.entries });
    }

    const resolved = await resolveLookup(word, sentence, {
      findCached: findEntriesByForm,
      askClaude: async (w, s) => {
        await assertUnderLimit(user.id);
        return lookupWord({ word: w, sentence: s, level });
      },
      store: (result, forms) => storeEntry(result, forms, user.id),
    });

    return "notGerman" in resolved ? respond({ notGerman: true }) : respond({ entry: resolved.entry });
  } catch (error) {
    if (error instanceof RateLimitedError) return fail("rate_limited", 429);
    if (error instanceof ClaudeRestingError) return fail("resting", 503);
    logger.error(
      "word lookup failed",
      error instanceof Anthropic.APIError
        ? { type: `${error.name} ${error.status}`, detail: error.message }
        : isDatabaseError(error)
          ? // Supabase errors are plain objects, not Errors; their message names a column or table, never learner text.
            { type: "database", code: error.code, detail: error.message }
          : { type: error instanceof LookupFailedError ? error.message : String(error) },
    );
    return fail("busy", 503);
  }
}

class RateLimitedError extends Error {}

/** A Supabase (PostgREST) error: an object with a code and a message. */
function isDatabaseError(error: unknown): error is { code: string; message: string } {
  return typeof error === "object" && error !== null && "code" in error && "message" in error;
}
