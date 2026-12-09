/**
 * What a lesson id looks like: a level letter and number, then the lesson ("a1-05"), an extra ("a1-e1") or a module's exam
 * practice ("a2-p1"). One place, so a new level works in the notes, the filters and the validators without hunting for
 * hard-coded "a1".
 */
export const LESSON_ID_PATTERN = /^[a-z]\d-(\d{2}|[ep]\d)$/;

export const isLessonId = (value: unknown): value is string => typeof value === "string" && LESSON_ID_PATTERN.test(value);

/** A module's exam practice ("a2-p1"): an optional lesson at the end of the module, in the Goethe and telc format. */
export const isExamPracticeId = (id: string): boolean => /-p\d+$/.test(id);

/** How a lesson is named to the learner: "Lesson 12", "Extra E1" or "Exam practice". */
export function lessonName(lesson: { id: string; number: string }): string {
  if (isExamPracticeId(lesson.id)) return "Exam practice";
  return /-e\d+$/.test(lesson.id) ? `Extra ${lesson.number}` : `Lesson ${lesson.number}`;
}

/** The lesson an item belongs to, from its id ("a1-01.scene.m1.1" gives "a1-01"), or undefined when the id does not start with one. */
export function lessonIdFromItemId(itemId: string): string | undefined {
  const first = itemId.split(".")[0];
  return isLessonId(first) ? first : undefined;
}
