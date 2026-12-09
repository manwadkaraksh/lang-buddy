import { levelOf } from "@/lib/content/levels";
import { notFound } from "next/navigation";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { getCast, getLesson } from "@/lib/content/load";

export const metadata = { title: "Dev: lesson" };

/** The lesson player with a step picker. Not available in production. */
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const lesson = getLesson((await params).id);
  if (!lesson) notFound();
  return <LessonPlayer lesson={lesson} cast={getCast(levelOf(lesson.id) ?? undefined)} devTools />;
}
