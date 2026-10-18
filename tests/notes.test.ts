import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { NOTE_TOPICS } from "@/lib/notes/config";
import { noteContentSchema, seedNoteSchema } from "@/lib/notes/note-schema";
import { toNote, parseTopic, type NoteRow } from "@/lib/notes/notes";
import { buildTsQuery, filterNotes } from "@/lib/notes/search";
import { noteSnapshotSchema } from "@/lib/notes/snapshot";
import type { Note } from "@/lib/notes/types";

const content = {
  title: "Dative",
  rule: "The dative marks who receives something.",
  body: "",
  examples: [{ german: "Ich gebe dem Mann das Buch.", english: "I give the man the book." }],
  exceptions: "",
  topic: "Cases" as const,
};

const note = (overrides: Partial<Note> = {}): Note => ({
  id: "n1",
  title: "The dative",
  rule: "Marks who receives something.",
  body: "Used after mit and nach.",
  examples: [{ german: "Ich fahre mit dem Bus.", english: "I go by bus." }],
  exceptions: "Nouns add -n.",
  topic: "Cases",
  isSystem: true,
  addedAt: "2026-10-01T00:00:00Z",
  updatedAt: "2026-10-01T00:00:00Z",
  ...overrides,
});

describe("buildTsQuery", () => {
  it("makes an OR query where each word also matches longer forms", () => {
    expect(buildTsQuery("dative plural")).toBe("dative:* | plural:*");
  });

  it("drops short and common words and repeats", () => {
    expect(buildTsQuery("How do I say the dative, the dative?")).toBe("dative:*");
  });

  it("keeps the short words a question can be about, matching them exactly", () => {
    expect(buildTsQuery("du or Sie to my teacher?")).toBe("du | sie | teacher:*");
    expect(buildTsQuery("How do I pronounce ei and ie?")).toBe("pronounce:* | ei | ie");
  });

  it("returns null when nothing searchable is left", () => {
    expect(buildTsQuery("")).toBeNull();
    expect(buildTsQuery("how do you say it")).toBeNull();
  });

  it("keeps only letters, so nothing typed can break the query", () => {
    expect(buildTsQuery("dativ'); drop table notes; --")).toBe("dativ:* | drop:* | table:* | notes:*");
    expect(buildTsQuery("(a | b) & !c")).toBeNull();
  });

  it("keeps German letters and caps the number of words", () => {
    expect(buildTsQuery("Straße Mädchen")).toBe("straße:* | mädchen:*");
    const many = Array.from({ length: 30 }, (_, i) => `word${String.fromCharCode(97 + (i % 26))}x`).join(" ");
    expect(buildTsQuery(many)?.split(" | ").length).toBeLessThanOrEqual(12);
  });
});

describe("filterNotes", () => {
  const notes = [
    note({ id: "a", title: "The dative", topic: "Cases" }),
    note({ id: "b", title: "Plural forms", rule: "Learn each plural.", body: "", examples: [], exceptions: "", topic: "Plurals" }),
  ];

  it("returns everything for an empty search and no topic", () => {
    expect(filterNotes(notes, "", "all")).toHaveLength(2);
  });

  it("matches words in any part of the note, ignoring case and accents", () => {
    expect(filterNotes(notes, "BUS", "all").map((n) => n.id)).toEqual(["a"]);
    expect(filterNotes(notes, "plural", "all").map((n) => n.id)).toEqual(["b"]);
  });

  it("needs every word to match", () => {
    expect(filterNotes(notes, "dative plural", "all")).toHaveLength(0);
  });

  it("filters by topic", () => {
    expect(filterNotes(notes, "", "Plurals").map((n) => n.id)).toEqual(["b"]);
  });
});

describe("noteContentSchema", () => {
  it("accepts a normal note and trims text", () => {
    const parsed = noteContentSchema.parse({ ...content, title: "  Dative  " });
    expect(parsed.title).toBe("Dative");
  });

  it("rejects an empty title or rule, an unknown topic and too many examples", () => {
    expect(noteContentSchema.safeParse({ ...content, title: " " }).success).toBe(false);
    expect(noteContentSchema.safeParse({ ...content, rule: "" }).success).toBe(false);
    expect(noteContentSchema.safeParse({ ...content, topic: "Food" }).success).toBe(false);
    const many = Array.from({ length: 6 }, () => content.examples[0]);
    expect(noteContentSchema.safeParse({ ...content, examples: many }).success).toBe(false);
  });
});

describe("noteSnapshotSchema", () => {
  it("accepts a deleted personal note and rejects a system source", () => {
    const snapshot = { ...content, id: "0b2f0f8e-3a53-4b6a-a1f4-6c4c3f0d9b11", source: "manual", createdAt: "2026-10-01T10:00:00+00:00" };
    expect(noteSnapshotSchema.safeParse(snapshot).success).toBe(true);
    expect(noteSnapshotSchema.safeParse({ ...snapshot, source: "system" }).success).toBe(false);
  });
});

describe("toNote and parseTopic", () => {
  const row: NoteRow = {
    id: "n1",
    owner_id: null,
    title: "T",
    rule: "R",
    body: "",
    examples: null,
    exceptions: "",
    topic: "Verbs",
    created_at: "2026-10-01T00:00:00Z",
    updated_at: "2026-10-02T00:00:00Z",
  };

  it("maps a row, treating no owner as a system note and missing examples as none", () => {
    expect(toNote(row)).toMatchObject({ isSystem: true, examples: [], addedAt: row.created_at, updatedAt: row.updated_at });
    expect(toNote({ ...row, owner_id: "u1" }).isSystem).toBe(false);
  });

  it("uses the bookmark time as addedAt when given", () => {
    expect(toNote(row, "2026-10-05T00:00:00Z").addedAt).toBe("2026-10-05T00:00:00Z");
  });

  it("parses only known topics", () => {
    expect(parseTopic("Word order")).toBe("Word order");
    expect(parseTopic("Food")).toBeNull();
    expect(parseTopic(undefined)).toBeNull();
  });
});

describe("the Grammar Guide files in content/notes", () => {
  const folder = join(process.cwd(), "content", "notes");
  const files = readdirSync(folder).filter((name) => name.endsWith(".json"));
  const parsed = files.map((name) => seedNoteSchema.safeParse(JSON.parse(readFileSync(join(folder, name), "utf-8"))));

  it("has notes, and every file is valid", () => {
    expect(files.length).toBeGreaterThanOrEqual(10);
    parsed.forEach((result, index) => expect(result.success, files[index]).toBe(true));
  });

  it("has a unique key per file, matching the file name", () => {
    const keys = parsed.map((result) => (result.success ? result.data.key : ""));
    expect(new Set(keys).size).toBe(keys.length);
    keys.forEach((key, index) => expect(`${key}.json`).toBe(files[index]));
  });

  it("covers the topics the app promises, and every note states its exceptions", () => {
    const data = parsed.flatMap((result) => (result.success ? [result.data] : []));
    for (const topic of ["Articles", "Cases", "Verbs", "Word order", "Plurals", "Pronunciation"] as const) {
      expect(data.some((n) => n.topic === topic), topic).toBe(true);
    }
    expect(NOTE_TOPICS).toContain("Other");
    data.forEach((n) => expect(n.exceptions.length, n.key).toBeGreaterThan(0));
  });
});
