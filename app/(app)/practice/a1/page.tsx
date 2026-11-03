import { A1WordList } from "@/components/A1WordList";
import { PageContainer } from "@/components/PageContainer";
import { lettersOf, parseA1Browse } from "@/lib/vocabulary/browse";
import { getA1Rows } from "@/lib/vocabulary/list";

export const metadata = { title: "A1 word list" };

/** Practice → A1 word list: every word and phrase of the A1 level, from A to Z. Open to every learner. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const rows = getA1Rows();
  const initialBrowse = parseA1Browse(await searchParams, lettersOf(rows));
  return (
    <PageContainer className="flex min-h-0 flex-col">
      <A1WordList rows={rows} initialBrowse={initialBrowse} />
    </PageContainer>
  );
}
