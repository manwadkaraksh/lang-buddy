import { PageContainer } from "@/components/PageContainer";
import { NotesView } from "@/components/NotesView";
import { ViewSwitch } from "@/components/ViewSwitch";
import { WordsView } from "@/components/WordsView";
import { parseNoteBrowse } from "@/lib/notes/browse";
import { getAllNotes } from "@/lib/notes/notes";
import { createClient } from "@/lib/supabase/server";
import { getSavedWords } from "@/lib/words/saved-words";

export const metadata = { title: "Collection" };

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
  const switcher = <ViewSwitch label="Collection view" basePath="/collection" views={VIEWS} current={current} />;

  // Words and Notes are grids that use the whole width of the page.
  return (
    <PageContainer className="max-w-none space-y-6">
      {current === "words" ? (
        <WordsView initialWords={await getSavedWords(supabase)} switcher={switcher} />
      ) : (
        <NotesView
          initialNotes={await getAllNotes(supabase)}
          initialBrowse={parseNoteBrowse(params)}
          openNoteId={params.note ?? null}
          switcher={switcher}
        />
      )}
    </PageContainer>
  );
}
