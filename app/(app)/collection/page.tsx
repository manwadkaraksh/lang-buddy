import { PageContainer } from "@/components/PageContainer";
import { GuideView } from "@/components/GuideView";
import { MyNotesView } from "@/components/MyNotesView";
import { ViewSwitch } from "@/components/ViewSwitch";
import { WordsView } from "@/components/WordsView";
import { getBookmarkedIds, getGuideNotes, getMyNotes, parseTopic } from "@/lib/notes/notes";
import { createClient } from "@/lib/supabase/server";
import { getSavedWords } from "@/lib/words/saved-words";

export const metadata = { title: "Collection" };

const VIEWS = [
  { id: "words", label: "Words" },
  { id: "notes", label: "Notes" },
] as const;

const NOTE_TABS = [
  { id: "guide", label: "Grammar Guide" },
  { id: "mine", label: "My notes" },
] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; tab?: string; q?: string; topic?: string }>;
}) {
  const { view, tab, q, topic } = await searchParams;
  const current = view === "notes" ? "notes" : "words";
  const noteTab = tab === "mine" ? "mine" : "guide";
  const supabase = await createClient();
  const switcher = <ViewSwitch label="Collection view" basePath="/collection" views={VIEWS} current={current} />;

  return (
    // Words is a grid that uses the whole width; Notes stays a reading column.
    <PageContainer className={current === "words" ? "max-w-none space-y-6" : "space-y-6"}>
      {current === "words" ? (
        <WordsView initialWords={await getSavedWords(supabase)} switcher={switcher} />
      ) : (
        <div className="space-y-4">
          {switcher}
          <ViewSwitch
            label="Notes view"
            basePath="/collection"
            views={NOTE_TABS}
            current={noteTab}
            param="tab"
            params={{ view: "notes" }}
          />
          {noteTab === "guide" ? (
            <GuideView
              notes={await getGuideNotes(supabase, { query: (q ?? "").slice(0, 200), topic: parseTopic(topic) })}
              bookmarkedIds={await getBookmarkedIds(supabase)}
              query={(q ?? "").slice(0, 200)}
              topic={parseTopic(topic)}
            />
          ) : (
            <MyNotesView initialNotes={await getMyNotes(supabase)} />
          )}
        </div>
      )}
    </PageContainer>
  );
}
