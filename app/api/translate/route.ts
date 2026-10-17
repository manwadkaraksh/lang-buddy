import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { isOverHourlyLimit } from "@/lib/ai/rate-limit";
import { TranslationFailedError, translateText } from "@/lib/ai/translate";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";
import { DIRECTIONS, MAX_TRANSLATE_CHARS, TRANSLATIONS_PER_HOUR } from "@/lib/translator/config";
import { toTranslateResponse } from "@/lib/translator/normalize";
import { countRequestsLastHour, recordRequest, removeRequest } from "@/lib/translator/rate-limit";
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
 * POST /api/translate. One structured Claude (Haiku) call per request; nothing is cached or stored
 * except a counter row for the hourly limit. The user id comes from the session.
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

  let requestId: string | null = null;
  try {
    if (isOverHourlyLimit(await countRequestsLastHour(supabase, user.id), TRANSLATIONS_PER_HOUR)) {
      return fail("rate_limited", 429);
    }
    requestId = await recordRequest(supabase, user.id, direction);

    const { data: profile } = await supabase.from("profiles").select("level").eq("id", user.id).maybeSingle();
    const result = await translateText({ text, direction, level: profile?.level ?? "A1" });
    return respond(toTranslateResponse(result));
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
