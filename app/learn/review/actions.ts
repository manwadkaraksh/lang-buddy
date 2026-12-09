"use server";

import { z } from "zod";
import { getCourseOf, getLesson } from "@/lib/content/load";
import { REVIEW_MAX } from "@/lib/learn/review";
import { checkStoredAnswer, GivenSchema } from "@/lib/learn/saved-answer";
import { logger } from "@/lib/logger";
import { createClient } from "@/lib/supabase/server";

const input = z.object({
  moduleId: z.string().max(24),
  answers: z.array(z.object({ lessonId: z.string().max(24), questionId: z.string().max(80), given: GivenSchema })).min(1).max(REVIEW_MAX),
});

/**
 * Saves a finished module review in the learner's quiz history. Each answer is checked again against the lesson's own answer
 * key (the browser's word about right and wrong is not trusted), and filed under the topic of the lesson's curated note.
 * It never touches lesson progress. Returns { ok: false } on any problem; the review itself has already been shown.
 */
export async function recordReview(raw: z.input<typeof input>): Promise<{ ok: boolean }> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { ok: false };
  const courseModule = getCourseOf(parsed.data.moduleId)?.modules.find((m) => m.id === parsed.data.moduleId);
  if (!courseModule) return { ok: false };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false };

  const topics = new Map<string, string>();
  const rows = [];
  for (const answer of parsed.data.answers) {
    if (!courseModule.lessonIds.includes(answer.lessonId)) continue;
    const lesson = getLesson(answer.lessonId);
    if (!lesson) continue;
    const checked = checkStoredAnswer(lesson, answer.questionId, answer.given);
    if (!checked) continue;
    if (!topics.has(lesson.id)) {
      const { data } = await supabase.from("notes").select("topic").eq("lesson_key", lesson.id).is("owner_id", null).limit(1).maybeSingle();
      topics.set(lesson.id, data?.topic ?? "Other");
    }
    rows.push({ user_id: user.id, lesson_id: lesson.id, question_type: "lesson_question", topic: topics.get(lesson.id), correct: checked.correct });
  }
  if (rows.length === 0) return { ok: false };

  const { error } = await supabase.from("quiz_attempts").insert(rows);
  if (error) {
    logger.error("record review failed", { code: error.code });
    return { ok: false };
  }
  return { ok: true };
}
