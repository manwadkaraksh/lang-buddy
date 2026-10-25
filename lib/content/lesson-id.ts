/**
 * What a lesson id looks like: a level letter and number, then the lesson ("a1-05"), or an extra ("a1-e1"). One place, so a
 * new level (a2-01) works in the notes, the filters and the validators without hunting for hard-coded "a1".
 */
export const LESSON_ID_PATTERN = /^[a-z]\d-(\d{2}|e\d)$/;

export const isLessonId = (value: unknown): value is string => typeof value === "string" && LESSON_ID_PATTERN.test(value);

/** The lesson an item belongs to, from its id ("a1-01.scene.m1.1" gives "a1-01"), or undefined when the id does not start with one. */
export function lessonIdFromItemId(itemId: string): string | undefined {
  const first = itemId.split(".")[0];
  return isLessonId(first) ? first : undefined;
}
