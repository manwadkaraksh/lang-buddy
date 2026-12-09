import { getCourse, getCourseOf, getLesson } from "@/lib/content/load";

/** The module (1 to 9) a lesson belongs to, within its own level, from that level's course.json. */
export function moduleNumberOf(lessonId: string): number | null {
  const index = (getCourseOf(lessonId) ?? getCourse()).modules.findIndex((module) => module.lessonIds.includes(lessonId));
  return index === -1 ? null : index + 1;
}

/** The columns that tag a saved word with the lesson it came from, worked out on the server from the lesson id. Null when the id is not a lesson. */
export function lessonTag(lessonId: string) {
  const lesson = getLesson(lessonId);
  if (!lesson) return null;
  return { lesson_key: lesson.id, lesson_number: lesson.number, module_number: moduleNumberOf(lesson.id) };
}
