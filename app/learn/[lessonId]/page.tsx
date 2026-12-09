import { levelOf } from "@/lib/content/levels";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { SavedWordsProvider } from "@/components/SavedWordsProvider";
import { WordCardHost } from "@/components/WordCardHost";
import { recordActivityDay } from "@/lib/admin/activity";
import { getAllLessonIds, getCast, getLesson } from "@/lib/content/load";
import { followingLesson } from "@/lib/learn/following-lesson";
import { getLessonNote } from "@/lib/learn/lesson-note";
import { createClient } from "@/lib/supabase/server";
import { getSavedMarks } from "@/lib/words/saved-forms";
import { lessonName } from "@/lib/content/lesson-id";

export const dynamicParams = false; // unknown ids are 404s

export function generateStaticParams() {
  return getAllLessonIds().map((lessonId) => ({ lessonId }));
}

export async function generateMetadata({ params }: { params: Promise<{ lessonId: string }> }) {
  const lesson = getLesson((await params).lessonId);
  return { title: lesson ? `${lessonName(lesson)}: ${lesson.title}` : "Lesson" };
}

export default async function LessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params;
  const lesson = getLesson(lessonId); // zod-parsed JSON, read at build time
  if (!lesson) notFound();
  // Lessons sit outside the app shell, so they bring their own saved-word marks and word card for the tappable German.
  const supabase = await createClient();
  const savedMarks = await getSavedMarks(supabase);
  // A lesson counts as a day of use for the admin page (the lesson player sits outside the app layout).
  const { data: claims } = await supabase.auth.getClaims();
  const learnerId = claims?.claims?.sub;
  if (learnerId) after(() => recordActivityDay(learnerId));
  return (
    <SavedWordsProvider initialForms={savedMarks.forms} initialEntryIds={savedMarks.entryIds}>
      <WordCardHost>
        <LessonPlayer lesson={lesson} cast={getCast(levelOf(lesson.id) ?? undefined)} persist following={followingLesson(lessonId)} lessonNote={getLessonNote(lessonId)} />
      </WordCardHost>
    </SavedWordsProvider>
  );
}
