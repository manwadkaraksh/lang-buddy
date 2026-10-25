import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { checkClaudeBudget } from "@/lib/ai/budget";
import { isOverHourlyLimit } from "@/lib/ai/rate-limit";
import { TranslationFailedError, translateText } from "@/lib/ai/translate";
import { logger } from "@/lib/logger";
import { createTranslatedEntry, findEntryByLemma } from "@/lib/words/dictionary";
import { createClient } from "@/lib/supabase/server";
import { DIRECTIONS, MAX_TRANSLATE_CHARS, TRANSLATIONS_PER_HOUR } from "@/lib/translator/config";
import { toTranslateResponse } from "@/lib/translator/normalize";
import { countRequestsLastHour, recordRequest, removeRequest } from "@/lib/translator/rate-limit";
import { resolveTranslatedWords } from "@/lib/translator/words";
import type { TranslateErrorKind, TranslateResponse } from "@/lib/translator/types";

const bodySchema = z.object({
  text: z.string().trim().min(1).max(MAX_TRANSLATE_CHARS),
  direction: z.enum(DIRECTIONS),
});

function respond(body: TranslateResponse, status = 200) {
  return Response.json(body, { status });
}

function fail(error: TranslateErrorKind, status: number) {
  return respond({ error }, status);
}

/**
 * POST /api/translate. One structured Claude (Haiku) call per request; the learner's text and the translation
 * are not stored. Stored: a counter row for the hourly limit, and shared dictionary entries for the words picked out. The user id comes from the session.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("unauthorized", 401);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("invalid", 400);
  const { text, direction } = parsed.data;

  if ((await checkClaudeBudget()) !== "ok") return fail("resting", 503);

  let requestId: string | null = null;
  try {
    if (isOverHourlyLimit(await countRequestsLastHour(supabase, user.id), TRANSLATIONS_PER_HOUR)) {
      return fail("rate_limited", 429);
    }
    requestId = await recordRequest(supabase, user.id, direction);

    const { data: profile } = await supabase.from("profiles").select("level").eq("id", user.id).maybeSingle();
    const result = await translateText({ text, direction, level: profile?.level ?? "A1" });
    const normalized = toTranslateResponse(result);
    if (!("translation" in normalized)) return respond(normalized);

    // The words come from the German sentence: the text itself, or the translation when going into German.
    // A failure here never costs the learner the translation; they just see no words.
    const germanSentence = direction === "de-en" ? text : normalized.translation;
    const words = await resolveTranslatedWords(
      normalized.words,
      germanSentence,
      { findExisting: findEntryByLemma, create: createTranslatedEntry },
      (wordError) => logger.error("translated word could not be stored", { type: String(wordError) }),
    );
    return respond({ translation: normalized.translation, words, hint: normalized.hint });
  } catch (error) {
    // A failed translation should not use up the learner's allowance.
    if (requestId) await removeRequest(supabase, requestId).catch(() => undefined);
    logger.error(
      "translation failed",
      error instanceof Anthropic.APIError
        ? { type: `${error.name} ${error.status}`, detail: error.message }
        : { type: error instanceof TranslationFailedError ? error.message : String(error) },
    );
    return fail("busy", 503);
  }
}
