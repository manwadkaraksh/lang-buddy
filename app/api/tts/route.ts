import { z } from "zod";
import { isSpeechConfigured, synthesize } from "@/lib/audio/azure";
import { MAX_CLIP_CHARS, MONTHLY_CHARACTER_CEILING, NEW_CLIPS_PER_HOUR } from "@/lib/audio/config";
import { createAudioAdmin, signedClipUrl, supabaseClipStore } from "@/lib/audio/clip-store";
import { ensureClip } from "@/lib/audio/clips";
import { charactersThisMonth, countNewClipsLastHour, recordNewClip, removeNewClip } from "@/lib/audio/rate-limit";
import { monthStartIso } from "@/lib/speech/limits";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";

// The browser sends who is speaking, never a voice name: the server picks the voice (lib/audio/voices.ts).
const bodySchema = z.object({
  text: z.string().trim().min(1).max(MAX_CLIP_CHARS),
  who: z.string().min(1).max(20).default("narrator"),
  look: z.number().int().min(0).max(3).optional(),
  locale: z.literal("de-CH").optional(),
});

type TtsError = "unauthorized" | "invalid" | "rate_limited" | "resting" | "unavailable";

function fail(error: TtsError, status: number) {
  return Response.json({ error }, { status });
}

/**
 * POST /api/tts. Returns a short-lived link to the clip for this text and speaker. A clip that already exists costs
 * nothing; a new one is made by Azure, stored, and reused for everyone afterwards. Only counts of characters are logged.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("unauthorized", 401);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("invalid", 400);
  const { text, ...speaker } = parsed.data;

  const admin = createAudioAdmin();
  const store = supabaseClipStore(admin);
  let requestId: string | null = null;
  try {
    const clip = await ensureClip(
      text,
      speaker,
      store,
      (clipText, voice, delivery) => {
        if (!isSpeechConfigured()) throw new Error("not configured");
        return synthesize(clipText, voice, delivery);
      },
      async () => {
        // If the counting function is not in the database yet (migration 0022), new clips still work and the log says so.
        const usedThisMonth = await charactersThisMonth(supabase, monthStartIso()).catch((error) => {
          logger.warn("monthly character ceiling could not be checked", { type: String(error) });
          return 0;
        });
        if (usedThisMonth + text.length > MONTHLY_CHARACTER_CEILING) throw new Resting();
        if ((await countNewClipsLastHour(supabase, user.id)) >= NEW_CLIPS_PER_HOUR) throw new RateLimited();
        requestId = await recordNewClip(supabase, user.id);
      },
    );
    logger.info("azure tts", { characters: clip.characters, voice: clip.voice, cached: !clip.created });
    return Response.json({ url: await signedClipUrl(admin, clip.hash) });
  } catch (error) {
    if (error instanceof RateLimited) return fail("rate_limited", 429);
    if (error instanceof Resting) return fail("resting", 503);
    // A failed clip should not use up the learner's allowance.
    if (requestId) await removeNewClip(supabase, requestId).catch(() => undefined);
    logger.error("audio clip failed", { type: error instanceof Error ? error.message : String(error) });
    return fail("unavailable", 503);
  }
}

class RateLimited extends Error {}
/** The monthly ceiling for all learners is reached: new clips rest until next month. */
class Resting extends Error {}
