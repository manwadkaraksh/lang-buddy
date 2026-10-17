import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { LookupFailedError, lookupWord } from "@/lib/ai/lookup-word";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/logger";
import { LOOKUPS_PER_HOUR, MAX_CONTEXT_CHARS, MAX_WORD_CHARS } from "@/lib/words/config";
import { countLookupsLastHour, findEntriesByForm, storeEntry } from "@/lib/words/dictionary";
import { resolveLookup } from "@/lib/words/resolve-lookup";
import type { LookupErrorKind, LookupResponse } from "@/lib/words/types";

const bodySchema = z.object({
  word: z.string().trim().min(1).max(MAX_WORD_CHARS),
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

  try {
    const { data: profile } = await supabase.from("profiles").select("level").eq("id", user.id).maybeSingle();
    const level = profile?.level ?? "A1";

    const resolved = await resolveLookup(word, sentence, {
      findCached: findEntriesByForm,
      askClaude: async (w, s) => {
        // Only a real Claude call counts towards the hourly limit.
        if ((await countLookupsLastHour(user.id)) >= LOOKUPS_PER_HOUR) throw new RateLimitedError();
        return lookupWord({ word: w, sentence: s, level });
      },
      store: (result, forms) => storeEntry(result, forms, user.id),
    });

    return "notGerman" in resolved ? respond({ notGerman: true }) : respond({ entry: resolved.entry });
  } catch (error) {
    if (error instanceof RateLimitedError) return fail("rate_limited", 429);
    logger.error(
      "word lookup failed",
      error instanceof Anthropic.APIError
        ? { type: `${error.name} ${error.status}`, detail: error.message }
        : { type: error instanceof LookupFailedError ? error.message : String(error) },
    );
    return fail("busy", 503);
  }
}

class RateLimitedError extends Error {}
