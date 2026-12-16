import { PageContainer } from "@/components/PageContainer";
import { NotesView } from "@/components/NotesView";
import { ViewSwitch } from "@/components/ViewSwitch";
import { WordsView } from "@/components/WordsView";
import { getCourse, getLesson, getOpenLevels } from "@/lib/content/load";
import { parseNoteBrowse, type CourseIndex } from "@/lib/notes/browse";
import { getAllNotes } from "@/lib/notes/notes";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { lockNotes, noteUnlock } from "@/lib/notes/unlock";
import { requireProfile } from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";
import { getSavedWords } from "@/lib/words/saved-words";

export const metadata = { title: "Collection" };

/**
 * The modules and lessons of every open level for the Words and Notes filters, from course.json and the lesson files.
 * Modules with no lessons yet are left out, as on Learn, so the filter never offers an empty module.
 */
function courseIndex(): CourseIndex {
  return getOpenLevels().flatMap((level) => getCourse(level).modules.flatMap((module, index) => module.lessonIds.length === 0 ? [] : [{
    id: module.id,
    level,
    number: index + 1,
    title: module.title,
    shortTitle: module.shortTitle,
    lessons: module.lessonIds.flatMap((id) => {
      const lesson = getLesson(id);
      return lesson ? [{ key: id, number: lesson.number, title: lesson.title }] : [];
    }),
  }]));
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
  // Choosing A2 (or starting an A2 lesson) opens every A1 note.
  const notes =
    current === "notes" ? lockNotes(await getAllNotes(supabase), noteUnlock(await getLessonProgress(supabase), (await requireProfile()).profile?.level)) : [];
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
