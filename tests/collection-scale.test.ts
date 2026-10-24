import { describe, expect, it } from "vitest";
import { WINDOW_SIZE, windowCount, windowStatus } from "@/lib/collection/window";
import { NO_NOTE_BROWSE, appliedNoteFilters, browseNotes, countByOrigin, noteBrowseParams, parseNoteBrowse, withoutNoteFilter } from "@/lib/notes/browse";
import { toNote, type NoteRow } from "@/lib/notes/notes";
import type { Note } from "@/lib/notes/types";
import { listWords, NO_FILTERS } from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";

const word = (i: number): SavedWord => ({
  id: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
  entryId: null,
  german: `Wort${i}`,
  lemma: `Wort${i}`,
  article: null,
  plural: null,
  partOfSpeech: "noun",
  english: `word ${i}`,
  example: null,
  source: "dictionary",
  createdAt: new Date(Date.UTC(2026, 0, 1) + i * 1000).toISOString(),
  review: null,
  forms: [],
});

describe("showing a long list a page at a time", () => {
  it("finds a word that is far beyond the first page, because search runs on the whole list", () => {
    const words = Array.from({ length: 3000 }, (_, i) => word(i));
    const hits = listWords(words, "Wort2147", NO_FILTERS, "newest");
    expect(hits.map((w) => w.lemma)).toEqual(["Wort2147"]);
    // Newest first: Wort2147 would be the 853rd item, far outside a first page of 60.
    const all = listWords(words, "", NO_FILTERS, "newest");
    expect(all.findIndex((w) => w.lemma === "Wort2147")).toBeGreaterThan(WINDOW_SIZE.desktop);
  });

  it("starts again at one page when the search, a filter or the sort changes", () => {
    expect(windowCount({ key: "a", count: 180 }, "a", 60)).toBe(180);
    expect(windowCount({ key: "a", count: 180 }, "b", 60)).toBe(60);
    expect(windowCount({ key: "a", count: 30 }, "a", 60)).toBe(60); // a wider screen never shows less than one page
  });

  it("says how many are shown, and nothing once everything is", () => {
    const noun = { one: "word", many: "words" };
    expect(windowStatus(60, 1284, noun)).toBe("Showing 60 of 1,284 words");
    expect(windowStatus(1284, 1284, noun)).toBeNull();
    expect(windowStatus(0, 1, noun)).toBe("Showing 0 of 1 word");
  });

  it("uses 60 on a wide screen and 30 on a phone", () => {
    expect(WINDOW_SIZE).toEqual({ desktop: 60, phone: 30 });
  });
});

const row = (overrides: Partial<NoteRow>): NoteRow => ({
  id: "n",
  owner_id: null,
  title: "T",
  rule: "R",
  body: "",
  examples: null,
  exceptions: "",
  topic: "Verbs",
  tags: null,
  lesson_key: null,
  lesson_number: null,
  module_number: null,
  source: "system",
  created_at: "2026-10-01T00:00:00Z",
  updated_at: "2026-10-01T00:00:00Z",
  ...overrides,
});

describe("where a note comes from", () => {
  const lesson = toNote(row({ id: "1", lesson_key: "a1-05", lesson_number: "5", module_number: 1 }));
  const general = toNote(row({ id: "2" }));
  const mine = toNote(row({ id: "3", owner_id: "u", source: "manual" }));
  const ask = toNote(row({ id: "4", owner_id: "u", source: "chat" }));
  const all: Note[] = [lesson, general, mine, ask];

  it("sorts every note into one of four origins", () => {
    expect(all.map((n) => n.origin)).toEqual(["lesson", "general", "mine", "ask"]);
    expect(countByOrigin(all)).toEqual({ lesson: 1, general: 1, mine: 1, ask: 1 });
  });

  it("filters by origin, and reads it from the link", () => {
    expect(browseNotes(all, { ...NO_NOTE_BROWSE, origin: "ask" })).toEqual([ask]);
    expect(browseNotes(all, { ...NO_NOTE_BROWSE, origin: "general" })).toEqual([general]);
    const browse = parseNoteBrowse({ from: "mine" });
    expect(browse.origin).toBe("mine");
    expect(noteBrowseParams(browse)).toEqual({ from: "mine" });
    expect(parseNoteBrowse({ from: "nowhere" }).origin).toBe("all");
  });

  it("makes a chip for it and removes only that filter", () => {
    expect(appliedNoteFilters({ ...NO_NOTE_BROWSE, origin: "ask" })).toEqual([{ key: "origin", label: "Saved from Ask" }]);
    expect(withoutNoteFilter({ ...NO_NOTE_BROWSE, origin: "ask", topic: "Verbs" }, "origin")).toMatchObject({ origin: "all", topic: "Verbs" });
  });
});
