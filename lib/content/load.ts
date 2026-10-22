import "server-only";
import castJson from "@/content/a1/cast.json";
import courseJson from "@/content/a1/course.json";
import a101 from "@/content/a1/lessons/a1-01.json";
import { Cast, Course } from "./course-schema";
import { Lesson } from "./schema";

// Every lesson file is imported here so Next bundles it at build time.
// scripts/validate-content.ts fails if a file in content/a1/lessons/ is missing from this map.
const LESSON_FILES: Record<string, unknown> = {
  "a1-01": a101,
};

const course = Course.parse(courseJson);
const cast = Cast.parse(castJson);
const lessons = new Map<string, Lesson>();

export function getCourse(): Course {
  return course;
}

export function getCast(): Cast {
  return cast;
}

export function getAllLessonIds(): string[] {
  return course.modules.flatMap((module) => module.lessonIds);
}

/** Returns the parsed lesson, or null when the id is not in the course. */
export function getLesson(id: string): Lesson | null {
  const cached = lessons.get(id);
  if (cached) return cached;
  if (!getAllLessonIds().includes(id) || !(id in LESSON_FILES)) return null;
  const lesson = Lesson.parse(LESSON_FILES[id]);
  lessons.set(id, lesson);
  return lesson;
}
