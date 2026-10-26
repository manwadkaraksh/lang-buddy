import { PageContainer } from "@/components/PageContainer";
import { NotesView } from "@/components/NotesView";
import { ViewSwitch } from "@/components/ViewSwitch";
import { WordsView } from "@/components/WordsView";
import { getCourse, getLesson } from "@/lib/content/load";
import { parseNoteBrowse, type CourseIndex } from "@/lib/notes/browse";
import { getAllNotes } from "@/lib/notes/notes";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { completedLessonIds, lockNotes } from "@/lib/notes/unlock";
import { createClient } from "@/lib/supabase/server";
import { getSavedWords } from "@/lib/words/saved-words";

export const metadata = { title: "Collection" };

/** The modules and lessons for the Notes filters, from course.json and the lesson files. */
function courseIndex(): CourseIndex {
  return getCourse().modules.map((module, index) => ({
    number: index + 1,
    title: module.title,
    shortTitle: module.shortTitle,
    lessons: module.lessonIds.flatMap((id) => {
      const lesson = getLesson(id);
      return lesson ? [{ key: id, number: lesson.number, title: lesson.title }] : [];
    }),
  }));
}

const VIEWS = [
  { id: "words", label: "Words" },
  { id: "notes", label: "Notes" },
] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const current = params.view === "notes" ? "notes" : "words";
  const supabase = await createClient();
  // Notes for lessons not finished yet come back without their content, so it never reaches the browser.
  const notes = current === "notes" ? lockNotes(await getAllNotes(supabase), completedLessonIds(await getLessonProgress(supabase))) : [];
  const switcher = <ViewSwitch label="Collection view" basePath="/collection" views={VIEWS} current={current} />;

  // Words and Notes are grids that use the whole width of the page.
  return (
    <PageContainer className="max-w-none space-y-6">
      {current === "words" ? (
        <WordsView initialWords={await getSavedWords(supabase)} course={courseIndex()} switcher={switcher} />
      ) : (
        <NotesView
          initialNotes={notes}
          initialBrowse={parseNoteBrowse(params)}
          // ?note=ID opens a note from the tutor chat; ?open=a1-05 opens the note of a lesson (from the Done screen).
          openNoteId={params.note ?? notes.find((note) => params.open && note.lessonKey === params.open)?.id ?? null}
          course={courseIndex()}
          switcher={switcher}
        />
      )}
    </PageContainer>
  );
}
