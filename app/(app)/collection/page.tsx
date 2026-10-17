import Link from "next/link";
import { cn } from "@/lib/utils";
import { ComingSoon } from "@/components/coming-soon";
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
      <nav aria-label="Collection view" className="inline-flex rounded-md bg-secondary p-1">
        {VIEWS.map(({ id, label }) => (
          <Link
            key={id}
            href={`/collection?view=${id}`}
            aria-current={current === id ? "page" : undefined}
            className={cn(
              "flex min-h-11 min-w-24 items-center justify-center rounded-md px-4 text-sm font-medium text-ink-2 transition-colors duration-200",
              "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring",
              // Selected view: fill + semibold + Senf underline (not fill alone).
              current === id &&
                "bg-surface font-semibold text-ink underline decoration-senf decoration-[3px] underline-offset-8",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
      {current === "words" ? (
        <WordsView initialWords={words} />
      ) : (
        <ComingSoon title="Notes" subtitle="Grammar Guide and My notes" milestone={2} />
      )}
    </div>
  );
}
