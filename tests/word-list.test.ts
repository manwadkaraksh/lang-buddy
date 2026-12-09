import { describe, expect, it } from "vitest";
import {
  NO_FILTERS,
  appliedFilters,
  countBySource,
  countLessonWords,
  filterWords,
  listWords,
  normalizeForSearch,
  searchWords,
  sortWords,
  typeLabel,
  withType,
  withoutFilter,
  wordLessonTag,
  wordTypes,
} from "@/lib/words/list";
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

  it("filters by source, several at once", () => {
    expect(filterWords(all, { ...NO_FILTERS, sources: ["lesson"] })).toEqual([strasse]);
    expect(filterWords(all, { ...NO_FILTERS, sources: ["lesson", "dictionary"] })).toEqual([strasse, gehen]);
  });

  it("filters by word type, ignoring case", () => {
    expect(filterWords(all, { ...NO_FILTERS, type: "verb" })).toEqual([gehen]);
    expect(filterWords([word({ lemma: "Haus", partOfSpeech: "Noun" })], { ...NO_FILTERS, type: "noun" })).toHaveLength(1);
  });

  it("filters nouns by article", () => {
    expect(filterWords(all, { ...NO_FILTERS, type: "noun", article: "das" })).toEqual([buch]);
  });

  it("combines filters", () => {
    expect(filterWords(all, { ...NO_FILTERS, sources: ["chat"], type: "noun", article: "die" })).toEqual([]);
  });

  it("filters by when a word was saved", () => {
    const now = Date.parse("2026-10-18T12:00:00+00:00");
    const today = word({ lemma: "heute", createdAt: "2026-10-18T08:00:00+00:00" });
    const lastWeek = word({ lemma: "gestern", createdAt: "2026-10-12T08:00:00+00:00" });
    const lastMonth = word({ lemma: "alt", createdAt: "2026-09-25T08:00:00+00:00" });
    const older = word({ lemma: "uralt", createdAt: "2026-08-01T08:00:00+00:00" });
    const list = [today, lastWeek, lastMonth, older];
    expect(filterWords(list, { ...NO_FILTERS, saved: "week" }, now)).toEqual([today, lastWeek]);
    expect(filterWords(list, { ...NO_FILTERS, saved: "month" }, now)).toEqual([today, lastWeek, lastMonth]);
    expect(filterWords(list, NO_FILTERS, now)).toEqual(list);
  });
});

describe("filter helpers", () => {
  it("lists the types the learner has, known ones first, with counts", () => {
    const list = [gehen, buch, strasse, word({ lemma: "unter", partOfSpeech: "preposition" }), word({ lemma: "schnell", partOfSpeech: "adjective" })];
    expect(wordTypes(list)).toEqual([
      { key: "noun", count: 2 },
      { key: "verb", count: 1 },
      { key: "adjective", count: 1 },
      { key: "preposition", count: 1 },
    ]);
    expect(typeLabel("noun")).toBe("Nouns");
    expect(typeLabel("preposition")).toBe("Prepositions");
  });

  it("counts every source, including ones with no words", () => {
    expect(countBySource([buch, strasse, gehen])).toEqual({ chat: 1, lesson: 1, dictionary: 1, translator: 0 });
  });

  it("makes one chip per active filter", () => {
    expect(appliedFilters(NO_FILTERS)).toEqual([]);
    expect(appliedFilters({ ...NO_FILTERS, type: "noun", article: "der", sources: ["chat", "dictionary"], saved: "week" })).toEqual([
      { key: "type", label: "Nouns" },
      { key: "source:dictionary", label: "Dictionary" },
      { key: "source:chat", label: "Chat" },
      { key: "saved", label: "This week" },
    ]);
  });

  it("filters by module and lesson, and makes chips for them", () => {
    const fromLesson = word({ lemma: "Moin", source: "lesson", lessonKey: "a1-01", lessonNumber: "1", moduleNumber: 1 });
    const other = word({ lemma: "Brot", source: "lesson", lessonKey: "a1-48", lessonNumber: "48", moduleNumber: 7 });
    const none = word({ lemma: "Hund", source: "dictionary" });
    const all = [fromLesson, other, none];
    expect(filterWords(all, { ...NO_FILTERS, module: "a1-m7" })).toEqual([other]);
    expect(filterWords(all, { ...NO_FILTERS, module: "a2-m7" })).toEqual([]);
    expect(filterWords(all, { ...NO_FILTERS, level: "a1" })).toEqual([fromLesson, other]);
    expect(filterWords(all, { ...NO_FILTERS, level: "a2" })).toEqual([]);
    expect(filterWords(all, { ...NO_FILTERS, lesson: "a1-01" })).toEqual([fromLesson]);
    expect(countLessonWords(all)).toBe(2);
    expect(wordLessonTag(other)).toBe("A1 · Lesson 48 · Module 7");
    expect(wordLessonTag(none)).toBeNull();
    const course = [{ id: "a1-m7", level: "a1" as const, number: 7, title: "Perfekt and Daily Life", shortTitle: "Perfekt", lessons: [{ key: "a1-48", number: "48", title: "The great supermarket mission" }] }];
    expect(appliedFilters({ ...NO_FILTERS, level: "a1", module: "a1-m7", lesson: "a1-48" }, course)).toEqual([
      { key: "level", label: "A1" },
      { key: "module", label: "A1 · Module 7 · Perfekt" },
      { key: "lesson", label: "A1 · Lesson 48" },
    ]);
    expect(withoutFilter({ ...NO_FILTERS, level: "a1", module: "a1-m7", lesson: "a1-48" }, "level")).toMatchObject({ level: "all", module: "all", lesson: "all" });
    expect(withoutFilter({ ...NO_FILTERS, module: "a1-m7", lesson: "a1-48" }, "module")).toMatchObject({ module: "all", lesson: "all" });
  });

  it("removes only the filter of the chip, and resets the article with the type", () => {
    const filters = { ...NO_FILTERS, type: "noun", article: "die" as const, sources: ["chat" as const, "lesson" as const], saved: "month" as const };
    expect(withoutFilter(filters, "source:chat").sources).toEqual(["lesson"]);
    expect(withoutFilter(filters, "saved").saved).toBe("any");
    expect(withoutFilter(filters, "type")).toMatchObject({ type: "all", article: "all", saved: "month" });
    expect(withType(filters, "verb").article).toBe("all");
    expect(withType(filters, "noun").article).toBe("die");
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

  it("needs-practice: then the card due longest, so unpracticed old words come first", () => {
    const oldWord = word({ lemma: "alt", createdAt: "2026-09-01T10:00:00+00:00", review: review("2026-09-01T10:00:00+00:00") });
    const newWord = word({ lemma: "neu", createdAt: "2026-10-09T10:00:00+00:00", review: review("2026-10-09T10:00:00+00:00") });
    expect(sortWords([newWord, oldWord], "needs-practice").map((w) => w.lemma)).toEqual(["alt", "neu"]);
  });

  it("oldest puts the first saved word first", () => {
    const older = word({ lemma: "alt", createdAt: "2026-10-01T10:00:00+00:00" });
    const newer = word({ lemma: "neu", createdAt: "2026-10-05T10:00:00+00:00" });
    expect(sortWords([newer, older], "oldest").map((w) => w.lemma)).toEqual(["alt", "neu"]);
  });

  it("az sorts by base form, ignoring case and accents", () => {
    const list = [word({ lemma: "Zug" }), word({ lemma: "über" }), word({ lemma: "Apfel" })];
    expect(sortWords(list, "az").map((w) => w.lemma)).toEqual(["Apfel", "über", "Zug"]);
  });

  it("does not change the original list", () => {
    const list = [buch, strasse];
    sortWords(list, "newest");
    expect(list).toEqual([buch, strasse]);
  });
});

describe("listWords", () => {
  it("searches, filters and sorts together", () => {
    const result = listWords([buch, strasse, gehen], "e", { ...NO_FILTERS, type: "noun", article: "die" }, "newest");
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
    lesson_key: null,
    lesson_number: null,
    module_number: null,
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
      lesson_key: null,
      lesson_number: null,
      module_number: null,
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
