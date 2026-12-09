import { describe, expect, it } from "vitest";
import {
  NO_NOTE_BROWSE,
  appliedNoteFilters,
  browseNotes,
  clearNoteFilters,
  formatNoteDate,
  noteBrowseParams,
  noteTopics,
  notePreview,
  parseNoteBrowse,
  plainText,
  readMinutes,
  withoutNoteFilter,
} from "@/lib/notes/browse";
import { applyFormat } from "@/lib/notes/format";
import type { Note } from "@/lib/notes/types";

const note = (overrides: Partial<Note> = {}): Note => ({
  id: "n1",
  title: "The dative",
  rule: "Marks who receives something.",
  body: "Used after mit and nach.",
  examples: [{ german: "Ich fahre mit dem Bus.", english: "I go by bus." }],
  exceptions: "Nouns add -n.",
  topic: "Cases",
  tags: [],
  written: [],
  lessonKey: null,
  lessonNumber: null,
  moduleNumber: null,
  isSystem: true,
  origin: "lesson",
  addedAt: "2026-10-10T10:00:00Z",
  updatedAt: "2026-10-10T10:00:00Z",
  ...overrides,
});

const curated = note({ id: "a", title: "The dative", topic: "Cases" });
const plural = note({
  id: "b",
  title: "Plural forms",
  rule: "Learn each plural.",
  body: "",
  examples: [],
  exceptions: "",
  topic: "Plurals",
  addedAt: "2026-10-16T10:00:00Z",
});
const mine = note({ id: "c", title: "Äpfel trick", isSystem: false, origin: "mine", topic: "Other", addedAt: "2026-10-18T10:00:00Z" });
const all = [curated, plural, mine];
const now = Date.parse("2026-10-18T12:00:00Z");
const ids = (notes: Note[]) => notes.map((n) => n.id);

describe("browseNotes", () => {
  it("returns everything, newest first, for no choices", () => {
    expect(ids(browseNotes(all, NO_NOTE_BROWSE, now))).toEqual(["c", "b", "a"]);
  });

  it("searches any part of a note, ignoring case and accents, and needs every word", () => {
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, query: "BUS" }, now))).toEqual(["c", "a"]);
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, query: "apfel" }, now))).toEqual(["c"]);
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, query: "dative plural" }, now))).toEqual([]);
  });

  it("finds a note by its topic name, and a note with no topic by 'no topic'", () => {
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, query: "plurals" }, now))).toEqual(["b"]);
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, query: "no topic" }, now))).toEqual(["c"]);
  });

  it("filters by curated or personal and by topic", () => {
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, kind: "curated" }, now))).toEqual(["b", "a"]);
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, kind: "personal" }, now))).toEqual(["c"]);
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, topic: "Plurals" }, now))).toEqual(["b"]);
  });

  it("filters by the last 7 or 30 days", () => {
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, date: "7" }, now))).toEqual(["c", "b"]);
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, date: "30" }, now))).toEqual(["c", "b", "a"]);
  });

  it("sorts oldest first and by title, ignoring accents", () => {
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, sort: "oldest" }, now))).toEqual(["a", "b", "c"]);
    expect(ids(browseNotes(all, { ...NO_NOTE_BROWSE, sort: "title" }, now))).toEqual(["c", "b", "a"]);
  });

  it("does not change the original list", () => {
    const list = [curated, mine];
    browseNotes(list, NO_NOTE_BROWSE, now);
    expect(ids(list)).toEqual(["a", "c"]);
  });
});

describe("URL choices", () => {
  it("reads valid choices and ignores unknown ones", () => {
    expect(parseNoteBrowse({ q: "dative", type: "personal", topic: "Cases", date: "7", sort: "title" })).toEqual({
      query: "dative",
      kind: "personal",
      topic: "Cases",
      origin: "all",
      level: "all",
      module: "all",
      lesson: "all",
      date: "7",
      sort: "title",
    });
    expect(parseNoteBrowse({ type: "x", topic: "Food", date: "99", sort: "up" })).toEqual(NO_NOTE_BROWSE);
  });

  it("reads module and lesson choices and ignores bad ones", () => {
    // An older link with a bare module number means that A1 module.
    const browse = parseNoteBrowse({ module: "3", lesson: "a1-e1" });
    expect(browse).toMatchObject({ module: "a1-m3", lesson: "a1-e1" });
    expect(noteBrowseParams(browse)).toMatchObject({ module: "a1-m3", lesson: "a1-e1" });
    expect(parseNoteBrowse({ level: "a2", module: "a2-m1" })).toMatchObject({ level: "a2", module: "a2-m1" });
    expect(parseNoteBrowse({ level: "b7", module: "zz" })).toMatchObject({ level: "all", module: "all" });
    expect(parseNoteBrowse({ module: "12", lesson: "lesson-1" })).toMatchObject({ module: "all", lesson: "all" });
  });

  it("opens the personal notes for an old My notes link", () => {
    expect(parseNoteBrowse({ tab: "mine" }).kind).toBe("personal");
    expect(parseNoteBrowse({ tab: "guide" }).kind).toBe("all");
  });

  it("writes only what differs from the defaults", () => {
    expect(noteBrowseParams(NO_NOTE_BROWSE)).toEqual({});
    expect(noteBrowseParams({ ...NO_NOTE_BROWSE, query: "x", kind: "curated", sort: "oldest" })).toEqual({
      q: "x",
      type: "curated",
      sort: "oldest",
    });
  });
});

describe("filters", () => {
  const browse = { ...NO_NOTE_BROWSE, query: "x", kind: "personal" as const, topic: "Cases", date: "30" as const };

  it("makes one chip per active filter, and none for the search", () => {
    expect(appliedNoteFilters(NO_NOTE_BROWSE)).toEqual([]);
    expect(appliedNoteFilters(browse)).toEqual([
      { key: "kind", label: "Personal" },
      { key: "topic", label: "Cases" },
      { key: "date", label: "Last 30 days" },
    ]);
  });

  it("removes one filter, or all filters but not the search", () => {
    expect(withoutNoteFilter(browse, "topic").topic).toBe("all");
    expect(withoutNoteFilter(browse, "topic").kind).toBe("personal");
    expect(clearNoteFilters(browse)).toEqual({ ...NO_NOTE_BROWSE, query: "x" });
  });

  it("lists only the topics that have notes, with counts", () => {
    expect(noteTopics(all)).toEqual([
      { topic: "Cases", count: 1 },
      { topic: "Plurals", count: 1 },
      { topic: "Other", count: 1 },
    ]);
  });
});

describe("describing a note", () => {
  it("formats the date like Sun, 18-10-2026 in UTC", () => {
    expect(formatNoteDate("2026-10-18T23:30:00Z")).toBe("Sun, 18-10-2026");
    expect(formatNoteDate("2026-01-05T00:00:00+00:00")).toBe("Mon, 05-01-2026");
    expect(formatNoteDate("nope")).toBe("");
  });

  it("strips Markdown for the preview and puts the rule first", () => {
    expect(plainText("### Title\n- **bold** item\n| a | b |\n|---|---|\n| 1 | 2 |")).toBe("Title bold item a b 1 2");
    expect(notePreview(note({ rule: "Rule.", body: "- one\n- two" }))).toBe("Rule. one two");
    expect(notePreview(note({ rule: "", body: "Only body" }))).toBe("Only body");
  });

  it("estimates reading time at 180 words a minute, at least one minute", () => {
    expect(readMinutes(note({ body: "", examples: [], exceptions: "" }))).toBe(1);
    const long = Array.from({ length: 400 }, () => "word").join(" ");
    expect(readMinutes(note({ body: long, examples: [], exceptions: "" }))).toBe(3);
  });
});

describe("applyFormat", () => {
  it("wraps the selection in bold or italic marks, and removes them again", () => {
    const bold = applyFormat("a word here", 2, 6, "bold");
    expect(bold).toEqual({ text: "a **word** here", start: 4, end: 8 });
    expect(applyFormat(bold.text, bold.start, bold.end, "bold").text).toBe("a word here");
    expect(applyFormat("x", 0, 1, "italic").text).toBe("*x*");
  });

  it("puts marks around the cursor when nothing is selected", () => {
    expect(applyFormat("ab", 1, 1, "bold")).toEqual({ text: "a****b", start: 3, end: 3 });
  });

  it("marks every selected line as a bullet or heading, and unmarks them", () => {
    const bullets = applyFormat("one\ntwo\nthree", 0, 7, "bullet");
    expect(bullets.text).toBe("- one\n- two\nthree");
    expect(applyFormat(bullets.text, 0, bullets.end, "bullet").text).toBe("one\ntwo\nthree");
    expect(applyFormat("title", 2, 2, "heading").text).toBe("## title");
  });

  it("does not double a mark that is already there", () => {
    expect(applyFormat("- one\ntwo", 0, 9, "bullet").text).toBe("- one\n- two");
  });
});
