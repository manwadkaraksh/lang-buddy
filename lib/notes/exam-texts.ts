import type { Lesson, Written } from "@/lib/content/schema";

/**
 * The written formats the exams ask learners to write: a form (A1 Schreiben Teil 1), an email or letter (A1 Teil 2,
 * A2 Teil 2) and a text message (A2 Teil 1). Cards, notices and displays are only read, so they stay in the lesson.
 */
export const EXAM_FORMATS: ReadonlySet<Written["format"]> = new Set(["form", "email", "letter", "chat"]);

/** A lesson's exam-style texts in lesson order: from its scenes, its reading exercises and its model answers. */
export function examTextsOf(lesson: Lesson): Written[] {
  const texts: Written[] = [];
  for (const step of lesson.steps) {
    if (step.type === "dialogue") step.moments.forEach((moment) => moment.written && texts.push(moment.written));
    else if (step.type === "exercise" && step.source.kind === "written") texts.push(step.source.written);
    else if (step.type === "yourTurn" && step.model.written) texts.push(step.model.written);
  }
  return texts.filter((written) => EXAM_FORMATS.has(written.format));
}
