import { notFound } from "next/navigation";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { SavedWordsProvider } from "@/components/SavedWordsProvider";
import { WordCardHost } from "@/components/WordCardHost";
import { getAllLessonIds, getCast, getLesson } from "@/lib/content/load";
import { followingLesson } from "@/lib/learn/following-lesson";
import { getLessonNote } from "@/lib/learn/lesson-note";
import { createClient } from "@/lib/supabase/server";
import { getSavedMarks } from "@/lib/words/saved-forms";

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
  // Lessons sit outside the app shell, so they bring their own saved-word marks and word card for the tappable German.
  const savedMarks = await getSavedMarks(await createClient());
  return (
    <SavedWordsProvider initialForms={savedMarks.forms} initialEntryIds={savedMarks.entryIds}>
      <WordCardHost>
        <LessonPlayer lesson={lesson} cast={getCast()} persist following={followingLesson(lessonId)} lessonNote={getLessonNote(lessonId)} />
      </WordCardHost>
    </SavedWordsProvider>
  );
}
