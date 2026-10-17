import { ComingSoon } from "@/components/coming-soon";
import { ViewSwitch } from "@/components/ViewSwitch";
import { WordsView } from "@/components/WordsView";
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
  searchParams: Promise<{ view?: string }>;
}) {
  const { view } = await searchParams;
  const current = view === "notes" ? "notes" : "words";
  const words = current === "words" ? await getSavedWords(await createClient()) : [];

  return (
    <div className="max-w-2xl space-y-6">
      <ViewSwitch label="Collection view" basePath="/collection" views={VIEWS} current={current} />
      {current === "words" ? (
        <WordsView initialWords={words} />
      ) : (
        <ComingSoon title="Notes" subtitle="Grammar Guide and My notes" milestone={2} />
      )}
    </div>
  );
}
