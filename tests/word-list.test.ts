import { describe, expect, it } from "vitest";
import { filterWords, listWords, normalizeForSearch, searchWords, sortWords } from "@/lib/words/list";
import { toSavedWord, type SavedWordRow } from "@/lib/words/saved-words";
import { snapshotToRows, toSnapshot, wordSnapshotSchema, type SavedWord } from "@/lib/words/snapshot";

function word(overrides: Partial<SavedWord> & { lemma: string }): SavedWord {
  return {
    id: "11111111-1111-4111-8111-111111111111",
    entryId: null,
    german: overrides.lemma,
    article: null,
    plural: null,
    partOfSpeech: "noun",
    english: "thing",
    example: null,
    source: "chat",
    createdAt: "2026-10-01T10:00:00+00:00",
    review: null,
    forms: [],
    ...overrides,
  };
}

const review = (due: string, lapses = 0) => ({
  due,
  stability: 0,
  difficulty: 0,
  elapsedDays: 0,
  scheduledDays: 0,
  learningSteps: 0,
  reps: 0,
  lapses,
  state: 0,
  lastReview: null,
});

const buch = word({ lemma: "Buch", article: "das", plural: "Bücher", english: "book", source: "chat" });
const strasse = word({ lemma: "Straße", article: "die", plural: "Straßen", english: "street", source: "lesson" });
const gehen = word({ lemma: "gehen", partOfSpeech: "verb", english: "to go", source: "dictionary" });

describe("normalizeForSearch", () => {
  it("ignores case, accents and ß", () => {
    expect(normalizeForSearch("  Büchern ")).toBe("buchern");
    expect(normalizeForSearch("Straße")).toBe("strasse");
  });
});

describe("searchWords", () => {
  const all = [buch, strasse, gehen];

  it("finds German words typed without accents", () => {
    expect(searchWords(all, "strasse")).toEqual([strasse]);
    expect(searchWords(all, "bucher")).toEqual([buch]);
  });

  it("finds a word by its plural", () => {
    expect(searchWords(all, "Strassen")).toEqual([strasse]);
  });

  it("also searches the English meaning", () => {
    expect(searchWords(all, "to go")).toEqual([gehen]);
  });

  it("returns everything for an empty search", () => {
    expect(searchWords(all, "   ")).toEqual(all);
  });
});

describe("filterWords", () => {
  const all = [buch, strasse, gehen];

  it("filters by source", () => {
    expect(filterWords(all, { source: "lesson", article: "all" })).toEqual([strasse]);
  });

  it("filters by article, including words with no article", () => {
    expect(filterWords(all, { source: "all", article: "das" })).toEqual([buch]);
    expect(filterWords(all, { source: "all", article: "none" })).toEqual([gehen]);
  });

  it("combines filters", () => {
    expect(filterWords(all, { source: "chat", article: "die" })).toEqual([]);
  });
});

describe("sortWords", () => {
  it("puts the newest saved word first", () => {
    const older = word({ lemma: "alt", createdAt: "2026-10-01T10:00:00+00:00" });
    const newer = word({ lemma: "neu", createdAt: "2026-10-05T10:00:00+00:00" });
    expect(sortWords([older, newer], "newest").map((w) => w.lemma)).toEqual(["neu", "alt"]);
  });

  it("needs-practice: most lapses first", () => {
    const easy = word({ lemma: "leicht", review: review("2026-10-02T10:00:00+00:00", 0) });
    const hard = word({ lemma: "schwer", review: review("2026-10-09T10:00:00+00:00", 3) });
    expect(sortWords([easy, hard], "needs-practice").map((w) => w.lemma)).toEqual(["schwer", "leicht"]);
  });

  it("needs-practice: then the card due longest, so unpractised old words come first", () => {
    const oldWord = word({ lemma: "alt", createdAt: "2026-09-01T10:00:00+00:00", review: review("2026-09-01T10:00:00+00:00") });
    const newWord = word({ lemma: "neu", createdAt: "2026-10-09T10:00:00+00:00", review: review("2026-10-09T10:00:00+00:00") });
    expect(sortWords([newWord, oldWord], "needs-practice").map((w) => w.lemma)).toEqual(["alt", "neu"]);
  });

  it("does not change the original list", () => {
    const list = [buch, strasse];
    sortWords(list, "newest");
    expect(list).toEqual([buch, strasse]);
  });
});

describe("listWords", () => {
  it("searches, filters and sorts together", () => {
    const result = listWords([buch, strasse, gehen], "e", { source: "all", article: "die" }, "newest");
    expect(result).toEqual([strasse]);
  });
});

describe("toSavedWord", () => {
  const row: SavedWordRow = {
    id: "11111111-1111-4111-8111-111111111111",
    entry_id: "22222222-2222-4222-8222-222222222222",
    german: "Büchern",
    lemma: "Buch",
    article: "das",
    plural: "Bücher",
    part_of_speech: "noun",
    english: "book",
    example: "Das Buch ist neu.",
    source: "chat",
    created_at: "2026-10-17T12:00:00.123456+00:00",
    reviews: {
      due: "2026-10-17T12:00:00.123456+00:00",
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      learning_steps: 0,
      reps: 0,
      lapses: 0,
      state: 0,
      last_review: null,
    },
    dictionary_entries: [{ forms: ["buch", "bücher"] }],
  };

  it("maps snake_case rows to camelCase, whether joins arrive as objects or lists", () => {
    const mapped = toSavedWord(row);
    expect(mapped).toMatchObject({ partOfSpeech: "noun", entryId: row.entry_id, forms: ["buch", "bücher"] });
    expect(mapped.review?.elapsedDays).toBe(0);
    expect(toSavedWord({ ...row, reviews: [row.reviews as never], dictionary_entries: { forms: ["x"] } }).forms).toEqual(["x"]);
  });

  it("handles a word with no card or entry", () => {
    const mapped = toSavedWord({ ...row, reviews: null, dictionary_entries: null });
    expect(mapped.review).toBeNull();
    expect(mapped.forms).toEqual([]);
  });
});

describe("restore (Undo) input", () => {
  const snapshot = toSnapshot(
    toSavedWord({
      id: "11111111-1111-4111-8111-111111111111",
      entry_id: null,
      german: "Buch",
      lemma: "Buch",
      article: "das",
      plural: "Bücher",
      part_of_speech: "noun",
      english: "book",
      example: null,
      source: "chat",
      created_at: "2026-10-17T12:00:00.123456+00:00",
      reviews: {
        due: "2026-10-18T12:00:00+00:00",
        stability: 2.5,
        difficulty: 5,
        elapsed_days: 1,
        scheduled_days: 1,
        learning_steps: 0,
        reps: 2,
        lapses: 1,
        state: 2,
        last_review: "2026-10-17T12:00:00+00:00",
      },
      dictionary_entries: null,
    }),
  );

  it("accepts a real snapshot", () => {
    expect(wordSnapshotSchema.safeParse(snapshot).success).toBe(true);
  });

  it("rejects bad values", () => {
    expect(wordSnapshotSchema.safeParse({ ...snapshot, article: "le" }).success).toBe(false);
    expect(wordSnapshotSchema.safeParse({ ...snapshot, id: "nope" }).success).toBe(false);
    expect(wordSnapshotSchema.safeParse({ ...snapshot, review: { ...snapshot.review, state: 9 } }).success).toBe(false);
  });

  it("always uses the signed-in learner as owner and keeps the card's schedule", () => {
    const { word: wordRow, review: reviewRow } = snapshotToRows("session-user", wordSnapshotSchema.parse(snapshot));
    expect(wordRow.user_id).toBe("session-user");
    expect(reviewRow?.user_id).toBe("session-user");
    expect(reviewRow).toMatchObject({ reps: 2, lapses: 1, state: 2, word_id: snapshot.id });
  });
});
