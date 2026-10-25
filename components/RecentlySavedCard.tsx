import Link from "next/link";
import { ArticlePill } from "@/components/ArticlePill";
import type { RecentWord } from "@/lib/words/word-counts";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";
const LINK =
  "inline-flex min-h-11 items-center font-semibold text-brand-ink underline underline-offset-4 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

/** The last few saved words, newest first, with a link to the whole Collection. Left out when there are none. */
export function RecentlySavedCard({ words, total }: { words: RecentWord[]; total: number }) {
  if (words.length === 0) return null;
  return (
    <section aria-labelledby="recently-saved" className="rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="recently-saved" className={LABEL}>
        Recently saved
      </h2>
      <ul className="mt-3 divide-y divide-line">
        {words.map((word) => (
          <li key={word.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-1 py-3 first:pt-0">
            {word.article && <ArticlePill article={word.article} />}
            <span lang="de" className="text-german font-semibold">
              {word.lemma}
            </span>
            <span className="text-ink-2">{word.english}</span>
          </li>
        ))}
      </ul>
      <Link href="/collection" className={LINK}>
        See all {total} {total === 1 ? "word" : "words"}
      </Link>
    </section>
  );
}
