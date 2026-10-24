import { notFound } from "next/navigation";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { getAllLessonIds, getCast, getLesson } from "@/lib/content/load";
import { followingLesson } from "@/lib/learn/following-lesson";
import { getLessonNote } from "@/lib/learn/lesson-note";

export const dynamicParams = false; // unknown ids are 404s

export function generateStaticParams() {
  return getAllLessonIds().map((lessonId) => ({ lessonId }));
}

export async function generateMetadata({ params }: { params: Promise<{ lessonId: string }> }) {
  const lesson = getLesson((await params).lessonId);
  return { title: lesson ? `Lesson ${lesson.number}: ${lesson.title}` : "Lesson" };
}

export default async function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const lesson = getLesson(lessonId); // zod-parsed JSON, read at build time
  if (!lesson) notFound();
  return <LessonPlayer lesson={lesson} cast={getCast()} persist following={followingLesson(lessonId)} lessonNote={getLessonNote(lessonId)} />;
}
