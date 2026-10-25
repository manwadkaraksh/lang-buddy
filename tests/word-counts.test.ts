import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { topicAvailability } from "@/lib/quiz/targets";
import type { SavedWord } from "@/lib/words/snapshot";
import { countsFromWords, getRecentWords, getWordCounts } from "@/lib/words/word-counts";

const NOW = Date.parse("2026-10-25T12:00:00Z");
const HOUR = 60 * 60 * 1000;
const iso = (offset: number) => new Date(NOW + offset).toISOString();

let nextId = 0;
function word(overrides: Partial<SavedWord> = {}): SavedWord {
  nextId += 1;
  return {
    id: `00000000-0000-4000-8000-${String(nextId).padStart(12, "0")}`,
    entryId: null,
    german: "Hund",
    lemma: "Hund",
    article: null,
    plural: null,
    partOfSpeech: "noun",
    english: "dog",
    example: null,
    source: "chat",
    lessonKey: null,
    lessonNumber: null,
    moduleNumber: null,
    createdAt: iso(-48 * HOUR),
    review: null,
    forms: [],
    ...overrides,
  };
}
const card = (due: string) => ({ due, stability: 1, difficulty: 5, elapsedDays: 0, scheduledDays: 1, learningSteps: 0, reps: 1, lapses: 0, state: 2, lastReview: null });

vi.mock("@/lib/words/saved-words", () => ({ getSavedWords: vi.fn() }));
import { getSavedWords } from "@/lib/words/saved-words";

afterEach(() => vi.clearAllMocks());

describe("counting words in code (the rule the database function must agree with)", () => {
  it("counts the total and what is due: a card due now or earlier, or the day saved if it was never reviewed", () => {
    const words = [
      word({ review: card(iso(-HOUR)) }), // due an hour ago
      word({ review: card(iso(0)) }), // due right now
      word({ review: card(iso(HOUR)) }), // due in an hour: not due
      word({ review: null, createdAt: iso(-24 * HOUR) }), // never reviewed, saved yesterday: due
      word({ review: null, createdAt: iso(HOUR) }), // never reviewed, "saved" in the future: not due
    ];
    expect(countsFromWords(words, NOW)).toMatchObject({ total: 5, due: 3 });
  });

  it("counts nouns by their article, and nouns with a plural unless the plural is empty or a dash", () => {
    const words = [
      word({ article: "der", plural: "-e" }),
      word({ article: "die", plural: "Frauen" }),
      word({ article: "das", plural: "-" }), // no plural
      word({ article: "das", plural: " - " }), // no plural, with spaces
      word({ article: "der", plural: "" }), // empty
      word({ article: "die", plural: null }),
      word({ article: null, plural: "Häuser" }), // a plural without an article is not a noun here
      word({ article: null, plural: null, partOfSpeech: "verb" }),
    ];
    expect(countsFromWords(words, NOW)).toMatchObject({ total: 8, nouns: 6, nounsWithPlural: 2 });
  });

  it("gives zeros for no words, and feeds topic availability the same way as before", () => {
    expect(countsFromWords([], NOW)).toEqual({ total: 0, due: 0, nouns: 0, nounsWithPlural: 0 });
    const few = topicAvailability({ nouns: 3, nounsWithPlural: 1 }, []);
    expect(few.Articles).toEqual({ available: false, reason: "Needs at least 4 saved nouns. You have 3." });
    expect(few.Plurals.available).toBe(false);
    const enough = topicAvailability({ nouns: 4, nounsWithPlural: 4 }, []);
    expect(enough.Articles.available && enough.Plurals.available).toBe(true);
  });
});

describe("getWordCounts", () => {
  it("uses the database function and does not read the words", async () => {
    const supabase = { rpc: () => ({ single: async () => ({ data: { total: 1200, due: 30, nouns: 700, nouns_with_plural: 650 }, error: null }) }) } as unknown as SupabaseClient;
    expect(await getWordCounts(supabase)).toEqual({ total: 1200, due: 30, nouns: 700, nounsWithPlural: 650 });
    expect(getSavedWords).not.toHaveBeenCalled();
  });

  it("falls back to reading and counting the words when the function fails, so a page never breaks", async () => {
    vi.mocked(getSavedWords).mockResolvedValue([word({ article: "der", plural: "-e" }), word({ article: null })]);
    const supabase = { rpc: () => ({ single: async () => ({ data: null, error: { code: "42883", message: "function does not exist" } }) }) } as unknown as SupabaseClient;
    const counts = await getWordCounts(supabase);
    expect(counts).toMatchObject({ total: 2, nouns: 1, nounsWithPlural: 1 });
    expect(getSavedWords).toHaveBeenCalledTimes(1);
  });
});

describe("getRecentWords", () => {
  const fake = (result: { data: unknown; error: { code: string } | null }) => {
    const calls: string[] = [];
    const chain: Record<string, unknown> = {};
    for (const name of ["select", "order", "limit"]) chain[name] = (...args: unknown[]) => (calls.push(`${name}(${args.join(",")})`), chain);
    chain.returns = async () => result;
    return { supabase: { from: () => chain } as unknown as SupabaseClient, calls };
  };

  it("asks for only the newest few, newest first, and only the columns the card shows", async () => {
    const { supabase, calls } = fake({ data: [{ id: "a", lemma: "Hund", article: "der", english: "dog" }], error: null });
    expect(await getRecentWords(supabase, 4)).toEqual([{ id: "a", lemma: "Hund", article: "der", english: "dog" }]);
    expect(calls).toContain("limit(4)");
    expect(calls).toContain("select(id, lemma, article, english)");
    expect(calls).toContain("order(created_at,[object Object])");
  });

  it("returns an empty list rather than breaking the page when the query fails", async () => {
    const { supabase } = fake({ data: null, error: { code: "XX000" } });
    expect(await getRecentWords(supabase, 4)).toEqual([]);
  });
});
