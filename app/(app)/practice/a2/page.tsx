import { A1WordList } from "@/components/A1WordList";
import { PageContainer } from "@/components/PageContainer";
import { isKnown } from "@/lib/quiz/a1-select";
import { createClient } from "@/lib/supabase/server";
import { lettersOf, parseA1Browse } from "@/lib/vocabulary/browse";
import { getA1Rows } from "@/lib/vocabulary/list";
import { loadA1Progress } from "@/lib/vocabulary/progress";

export const metadata = { title: "A2 word list" };

/** Practice → A2 word list: the words and phrases the A2 course teaches that the A1 list does not have, from A to Z. Open to every learner. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const rows = getA1Rows("a2");
  const initialBrowse = parseA1Browse(await searchParams, lettersOf(rows));
  // Without the progress table (migration 0030) the list simply has no "known" marks.
  const loaded = await loadA1Progress(await createClient()).catch(() => ({ isReady: false as const }));
  const knownIds = loaded.isReady ? [...loaded.progress.values()].filter(isKnown).map((row) => row.itemId) : null;
  return (
    <PageContainer className="flex min-h-0 flex-col">
      <A1WordList level="a2" rows={rows} initialBrowse={initialBrowse} knownIds={knownIds} />
    </PageContainer>
  );
}
