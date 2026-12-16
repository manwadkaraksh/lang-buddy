import { buildCoursePath, type LessonProgress, type LessonStatus, type ModuleStatus } from "@/lib/content/course-progress";
import type { AvatarWho } from "@/components/learn/avatar/avatar-types";
import type { Course } from "@/lib/content/course-schema";
import { lessonSpeakers } from "@/lib/content/lesson-speakers";
import type { Lesson } from "@/lib/content/schema";
import { canReviewModule } from "@/lib/learn/review";

/** One lesson as the course map shows it: only plain data, so it can go to the browser. */
export type LessonView = {
  id: string;
  /** "1", "E1" */
  number: string;
  title: string;
  goal: string;
  minutes: number;
  status: LessonStatus;
  isExtra: boolean;
  /** Recommended but skippable (lesson 0): counted apart from the main lessons. */
  isOptional: boolean;
  bestScore: number | null;
  /** The first words of the lesson, for the "You'll learn" chips. */
  words: string[];
  stepCount: number;
  questionCount: number;
  cast: AvatarWho[];
  /** For a locked lesson: the lesson to finish first. */
  lockedBy: { number: string; title: string } | null;
};

export type ModuleView = {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  description: string;
  task: string;
  status: ModuleStatus;
  completed: number;
  total: number;
  isComplete: boolean;
  /** Enough lessons are completed for "Review this module". */
  canReview: boolean;
  lessons: LessonView[];
};

export type CourseView = {
  level: string;
  /** The story's lead (Maya, Priya), who marks the next lesson. */
  lead: AvatarWho;
  title: string;
  completed: number;
  total: number;
  modules: ModuleView[];
  /** The lesson to start or continue, or null once the whole course is done. */
  nextLessonId: string | null;
};

const WORD_CHIPS = 7;

/** Builds what the course map screen needs from the course, the lessons and the learner's progress rows. */
export function buildCourseView(course: Course, getLesson: (id: string) => Lesson | null, progress: LessonProgress[], lead: AvatarWho = "maya"): CourseView {
  const path = buildCoursePath(course, progress);
  const lessonOf = new Map<string, Lesson>();
  for (const entry of path.lessons) {
    const lesson = getLesson(entry.lessonId);
    if (lesson) lessonOf.set(entry.lessonId, lesson);
  }

  // The main lesson that has to be finished before this one opens.
  const mainBefore = (index: number) => {
    for (let i = index - 1; i >= 0; i -= 1) if (!path.lessons[i].isExtra && !path.lessons[i].isOptional) return path.lessons[i];
    return null;
  };

  // A module with no lessons yet (a level still being built, like A2 while its later modules are written) is left off the
  // map, so the course grows as modules land and a learner who finishes the last ready module is not shown an empty one.
  const modules: ModuleView[] = path.modules.filter((entry) => entry.lessons.length > 0).map((entry) => ({
    id: entry.module.id,
    number: entry.number,
    title: entry.module.title,
    shortTitle: entry.module.shortTitle,
    subtitle: entry.module.subtitle,
    description: entry.module.description,
    task: entry.module.task,
    status: entry.status,
    completed: entry.completed,
    total: entry.total,
    isComplete: entry.isComplete,
    canReview: canReviewModule(entry.lessons.filter((lesson) => lesson.status === "completed").length),
    lessons: entry.lessons.flatMap((lessonEntry) => {
      const lesson = lessonOf.get(lessonEntry.lessonId);
      if (!lesson) return [];
      const before = lessonEntry.status === "locked" ? mainBefore(lessonEntry.index) : null;
      const beforeLesson = before ? lessonOf.get(before.lessonId) : null;
      const questions = lesson.steps.flatMap((step) => (step.type === "quiz" ? step.questions : []));
      return [
        {
          id: lesson.id,
          number: lesson.number,
          title: lesson.title,
          goal: lesson.goal,
          minutes: lesson.minutes,
          status: lessonEntry.status,
          isExtra: lessonEntry.isExtra,
          isOptional: lessonEntry.isOptional,
          bestScore: lessonEntry.progress?.bestScore ?? null,
          words: lesson.words.filter((word) => word.pos !== "other").slice(0, WORD_CHIPS).map((word) => word.de),
          stepCount: lesson.steps.length,
          questionCount: questions.length,
          cast: lessonSpeakers(lesson),
          lockedBy: beforeLesson ? { number: beforeLesson.number, title: beforeLesson.title } : null,
        },
      ];
    }),
  }));

  return { level: course.level, lead, title: course.title, completed: path.completed, total: path.total, modules, nextLessonId: path.next?.lessonId ?? null };
}
