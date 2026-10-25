import { z } from "zod";
import { logger } from "@/lib/logger";
import { assessPronunciation, SpeechScoringError } from "@/lib/speech/azure";
import { MAX_RECORDING_SECONDS, MAX_REFERENCE_CHARS, MAX_WAV_BYTES } from "@/lib/speech/config";
import { countTriesLastHour, decideLimits, recordTry, removeTry, secondsThisMonth } from "@/lib/speech/limits";
import { toSpeechResult, wordsToWorkOn } from "@/lib/speech/result";
import { readWavInfo } from "@/lib/speech/wav";
import { createClient } from "@/lib/supabase/server";

export type AssessError = "unauthorized" | "invalid" | "too_many" | "resting" | "no_speech" | "unavailable";

const fieldsSchema = z.object({
  text: z.string().trim().min(1).max(MAX_REFERENCE_CHARS),
  lessonId: z
    .string()
    .regex(/^[a-z0-9][a-z0-9.-]*$/)
    .max(24)
    .optional(),
});

function fail(error: AssessError, status: number) {
  return Response.json({ error }, { status });
}

/**
 * POST /api/speech/assess (multipart: `audio` is a 16 kHz mono WAV of up to 15 seconds, `text` is the sentence it should be).
 * Scores the recording with Azure and saves only the scores. The recording is neither stored nor logged. Limits: a number of
 * tries per learner per hour, and a monthly ceiling for everyone under Azure's free allowance.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return fail("unauthorized", 401);

  const form = await request.formData().catch(() => null);
  const file = form?.get("audio");
  const fields = fieldsSchema.safeParse({ text: form?.get("text"), lessonId: form?.get("lessonId") ?? undefined });
  if (!fields.success || !(file instanceof File) || file.size > MAX_WAV_BYTES) return fail("invalid", 400);

  const wav = new Uint8Array(await file.arrayBuffer());
  const info = readWavInfo(wav);
  if (!info || info.seconds > MAX_RECORDING_SECONDS + 0.5) return fail("invalid", 400);

  let tryId: string | null = null;
  try {
    const decision = decideLimits({ triesLastHour: await countTriesLastHour(supabase, user.id), secondsThisMonth: await secondsThisMonth(supabase), seconds: info.seconds });
    if (decision !== "ok") return fail(decision, decision === "resting" ? 503 : 429);
    tryId = await recordTry(supabase, user.id, info.seconds);

    const result = toSpeechResult(await assessPronunciation(wav, fields.data.text));
    logger.info("azure pronunciation", { seconds: Math.round(info.seconds * 10) / 10, scored: result !== null });
    // Azure heard no speech it could score: the seconds were still sent, so the try stays counted.
    if (!result) return fail("no_speech", 422);

    const { error } = await supabase.from("speaking_attempts").insert({
      user_id: user.id,
      reference_text: fields.data.text,
      lesson_id: fields.data.lessonId ?? null,
      accuracy: result.accuracy,
      fluency: result.fluency,
      completeness: result.completeness,
      pron_score: result.pron,
      flagged_words: wordsToWorkOn(result).map((word) => word.word),
    });
    // The learner still gets the result if saving the score fails.
    if (error) logger.error("save speaking attempt failed", { code: error.code });
    return Response.json({ result });
  } catch (error) {
    // A try that never reached a score does not use up the allowance.
    if (tryId) await removeTry(supabase, tryId).catch(() => undefined);
    logger.error("pronunciation scoring failed", { type: error instanceof SpeechScoringError ? error.message : String(error) });
    return fail("unavailable", 503);
  }
}
