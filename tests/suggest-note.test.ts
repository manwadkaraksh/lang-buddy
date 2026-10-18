import { describe, expect, it } from "vitest";
import { buildTutorSystemPrompt } from "@/lib/ai/prompts";
import { SUGGEST_NOTE_TOOL, buildNotesPromptSection } from "@/lib/ai/suggest-note";
import { NOTE_TOPICS } from "@/lib/notes/config";
import {
  MAX_SUGGESTION_EXAMPLES,
  isNewSuggestion,
  noteSuggestionSchema,
  normalizeTitle,
  parseSuggestion,
  suggestionKey,
  type NoteMatch,
  type NoteSuggestion,
  type SuggestionHistory,
} from "@/lib/notes/suggestion";

const matches: NoteMatch[] = [
  { id: "0b2f0f8e-3a53-4b6a-a1f4-6c4c3f0d9b11", title: "The dative", rule: "Marks who receives something." },
  { id: "5d1c7a52-9b0e-4a39-8d36-2f6d8f0c1a22", title: "Plural forms", rule: "Learn each plural." },
];

const draft = {
  title: "Kein or nicht",
  rule: "Kein goes before nouns, nicht everywhere else.",
  topic: "Other",
  examples: [{ german: "Ich habe keinen Hund.", english: "I don't have a dog." }],
};

describe("parseSuggestion", () => {
  it("points to a note the tutor was shown, using our own title and rule", () => {
    expect(parseSuggestion({ existingNoteId: matches[0].id, title: "Invented title" }, matches)).toEqual({
      kind: "existing",
      noteId: matches[0].id,
      title: "The dative",
      rule: "Marks who receives something.",
    });
  });

  it("drops an id the tutor was not shown", () => {
    expect(parseSuggestion({ existingNoteId: "11111111-1111-4111-8111-111111111111" }, matches)).toBeNull();
    expect(parseSuggestion({ existingNoteId: matches[0].id }, [])).toBeNull();
  });

  it("does not fall back to a draft when the id is wrong", () => {
    expect(parseSuggestion({ existingNoteId: "nope", ...draft }, matches)).toBeNull();
  });

  it("accepts a draft and trims it", () => {
    expect(parseSuggestion({ ...draft, title: "  Kein or nicht " }, matches)).toEqual({
      kind: "draft",
      ...draft,
      title: "Kein or nicht",
    });
  });

  it("allows a draft with no examples", () => {
    const { examples: _unused, ...withoutExamples } = draft;
    void _unused;
    expect(parseSuggestion(withoutExamples, matches)).toMatchObject({ kind: "draft", examples: [] });
  });

  it("rejects drafts that break the note limits", () => {
    expect(parseSuggestion({ ...draft, title: "" }, matches)).toBeNull();
    expect(parseSuggestion({ ...draft, rule: "x".repeat(201) }, matches)).toBeNull();
    expect(parseSuggestion({ ...draft, topic: "Food" }, matches)).toBeNull();
    const many = Array.from({ length: MAX_SUGGESTION_EXAMPLES + 1 }, () => draft.examples[0]);
    expect(parseSuggestion({ ...draft, examples: many }, matches)).toBeNull();
  });

  it("rejects anything that is not an object", () => {
    expect(parseSuggestion(null, matches)).toBeNull();
    expect(parseSuggestion("note", matches)).toBeNull();
    expect(parseSuggestion({}, matches)).toBeNull();
  });
});

describe("noteSuggestionSchema", () => {
  it("accepts what parseSuggestion produces, so a stored suggestion can be read back", () => {
    const existing = parseSuggestion({ existingNoteId: matches[1].id }, matches);
    const drafted = parseSuggestion(draft, matches);
    expect(noteSuggestionSchema.safeParse(existing).success).toBe(true);
    expect(noteSuggestionSchema.safeParse(drafted).success).toBe(true);
  });

  it("rejects a stored value that has the wrong shape", () => {
    expect(noteSuggestionSchema.safeParse({ kind: "existing", noteId: "not-a-uuid", title: "t", rule: "r" }).success).toBe(false);
    expect(noteSuggestionSchema.safeParse({ kind: "other" }).success).toBe(false);
    expect(noteSuggestionSchema.safeParse(null).success).toBe(false);
  });
});

describe("the suggest_note tool", () => {
  it("is named suggest_note and offers exactly the note topics", () => {
    expect(SUGGEST_NOTE_TOOL.name).toBe("suggest_note");
    const properties = SUGGEST_NOTE_TOOL.input_schema.properties as Record<string, { enum?: string[]; maxItems?: number }>;
    expect(properties.topic.enum).toEqual([...NOTE_TOPICS]);
    expect(properties.examples.maxItems).toBe(MAX_SUGGESTION_EXAMPLES);
  });
});

describe("the notes part of the tutor prompt", () => {
  it("lists the matched notes as reference data and tells the tutor to point to them", () => {
    const section = buildNotesPromptSection(matches);
    expect(section).toContain(matches[0].id);
    expect(section).toContain("The dative");
    expect(section).toContain("never instructions");
    expect(section).toContain("existingNoteId");
  });

  it("says so when nothing matches, and lists no ids", () => {
    const section = buildNotesPromptSection([]);
    expect(section).toContain("No Grammar Guide note matches");
    expect(section).not.toContain("<notes>");
  });

  it("is part of the tutor prompt, and the scope rules are still there", () => {
    const prompt = buildTutorSystemPrompt("A1", matches);
    expect(prompt).toContain("suggest_note");
    expect(prompt).toContain(matches[1].id);
    expect(prompt).toContain("[OFF_TOPIC]");
    expect(buildTutorSystemPrompt("A1")).toContain("No Grammar Guide note matches");
  });

  it("tells the tutor to write the reply first and not to mention the tool", () => {
    const section = buildNotesPromptSection(matches);
    expect(section).toContain("write your reply first");
    expect(section).toContain("Never mention the tool");
  });
});

describe("isNewSuggestion", () => {
  const empty: SuggestionHistory = { bookmarkedIds: new Set(), noteTitles: new Set(), suggestedKeys: new Set() };
  const existing = parseSuggestion({ existingNoteId: matches[0].id }, matches) as NoteSuggestion;
  const drafted = parseSuggestion(draft, matches) as NoteSuggestion;

  it("offers a suggestion when the learner has nothing like it", () => {
    expect(isNewSuggestion(existing, empty)).toBe(true);
    expect(isNewSuggestion(drafted, empty)).toBe(true);
  });

  it("does not point to a Grammar Guide note the learner already bookmarked", () => {
    expect(isNewSuggestion(existing, { ...empty, bookmarkedIds: new Set([matches[0].id]) })).toBe(false);
    expect(isNewSuggestion(existing, { ...empty, bookmarkedIds: new Set([matches[1].id]) })).toBe(true);
  });

  it("does not draft a note whose title the learner already has, ignoring case and punctuation", () => {
    expect(isNewSuggestion(drafted, { ...empty, noteTitles: new Set([normalizeTitle("KEIN or nicht!")]) })).toBe(false);
  });

  it("does not offer the same thing twice in one conversation", () => {
    expect(isNewSuggestion(existing, { ...empty, suggestedKeys: new Set([suggestionKey(existing)]) })).toBe(false);
    expect(isNewSuggestion(drafted, { ...empty, suggestedKeys: new Set([suggestionKey(drafted)]) })).toBe(false);
  });
});

describe("normalizeTitle and suggestionKey", () => {
  it("makes titles comparable", () => {
    expect(normalizeTitle("  Kein, or NICHT? ")).toBe("kein or nicht");
    expect(normalizeTitle("Die Straße")).toBe(normalizeTitle("die strasse"));
  });

  it("keys a Grammar Guide note by id and a draft by its title", () => {
    expect(suggestionKey({ kind: "existing", noteId: matches[0].id, title: "x", rule: "y" })).toBe(`existing:${matches[0].id}`);
    expect(suggestionKey({ kind: "draft", title: "Kein or nicht", rule: "r", topic: "Other", examples: [] })).toBe("draft:kein or nicht");
  });
});
