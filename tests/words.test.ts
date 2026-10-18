import { describe, expect, it, vi } from "vitest";
import { lookupResultSchema, type LookupResult } from "@/lib/ai/lookup-schema";
import { buildLookupSystemPrompt } from "@/lib/ai/lookup-word";
import { deTagsToMarkdown, stripDeTags } from "@/lib/words/de-tags";
import { newReviewRow } from "@/lib/words/new-review-card";
import { formsToStore, resolveLookup, type LookupDeps } from "@/lib/words/resolve-lookup";
import { sentenceAround, tokenize } from "@/lib/words/tokenize";
import type { WordEntry } from "@/lib/words/types";

const buch: WordEntry = {
  id: "11111111-1111-4111-8111-111111111111",
  lemma: "Buch",
  article: "das",
  plural: "Bücher",
  partOfSpeech: "noun",
  english: "book",
  forms: ["buch", "buches", "bücher", "büchern"],
  example: "Das Buch ist neu.",
  note: null,
  tags: [],
  senses: [],
  inflections: [],
};

const buchResult: LookupResult = {
  isGermanWord: true,
  lemma: "Buch",
  article: "das",
  plural: "Bücher",
  partOfSpeech: "noun",
  english: "book",
  forms: ["Buch", "Buches", "Bücher", "Büchern"],
  example: "Das Buch ist neu.",
  note: null,
};

function deps(overrides: Partial<LookupDeps> = {}): LookupDeps {
  return {
    findCached: vi.fn(async () => []),
    askClaude: vi.fn(async () => buchResult),
    store: vi.fn(async () => buch),
    ...overrides,
  };
}

describe("tokenize", () => {
  it("splits words from punctuation and keeps German letters whole", () => {
    expect(tokenize("Die Straße, bitte!")).toEqual([
      { text: "Die", isWord: true },
      { text: " ", isWord: false },
      { text: "Straße", isWord: true },
      { text: ", ", isWord: false },
      { text: "bitte", isWord: true },
      { text: "!", isWord: false },
    ]);
  });

  it("keeps hyphenated words together and leaves digits alone", () => {
    const words = tokenize("E-Mail 2024").filter((t) => t.isWord);
    expect(words.map((t) => t.text)).toEqual(["E-Mail"]);
  });

  it("returns nothing for empty text", () => {
    expect(tokenize("")).toEqual([]);
  });
});

describe("sentenceAround", () => {
  it("finds the sentence that contains the word", () => {
    const text = "Das ist gut. Ich lese Büchern vor. Tschüss!";
    expect(sentenceAround(text, "Büchern", 300)).toBe("Ich lese Büchern vor.");
  });

  it("falls back to the word and respects the length limit", () => {
    expect(sentenceAround("Hallo", "Welt", 300)).toBe("Welt");
    expect(sentenceAround("Ein sehr langer Satz mit Buch", "Buch", 10)).toHaveLength(10);
  });
});

describe("de tags", () => {
  it("turns complete tags into links and strips them for plain text", () => {
    const text = "Say <de>das Buch</de> now";
    expect(deTagsToMarkdown(text)).toBe("Say [das Buch](de:x) now");
    expect(stripDeTags(text)).toBe("Say das Buch now");
  });

  it("copes with a half-streamed reply", () => {
    expect(deTagsToMarkdown("Say <de>das Bu")).toBe("Say das Bu");
    expect(deTagsToMarkdown("Say <de>das Buch</d")).toBe("Say das Buch");
    expect(deTagsToMarkdown("Say <")).toBe("Say ");
  });

  it("works inside bold text and removes brackets from the link label", () => {
    expect(deTagsToMarkdown("**<de>der Tisch</de>**")).toBe("**[der Tisch](de:x)**");
    expect(deTagsToMarkdown("<de>[x]</de>")).toBe("[x](de:x)");
  });
});

describe("lookupResultSchema", () => {
  it("accepts a full noun entry", () => {
    expect(lookupResultSchema.safeParse(buchResult).success).toBe(true);
  });

  it("rejects an unknown article or part of speech", () => {
    expect(lookupResultSchema.safeParse({ ...buchResult, article: "le" }).success).toBe(false);
    expect(lookupResultSchema.safeParse({ ...buchResult, partOfSpeech: "thing" }).success).toBe(false);
  });
});

describe("buildLookupSystemPrompt", () => {
  it("states the level and the article and plural rule", () => {
    const prompt = buildLookupSystemPrompt("A1");
    expect(prompt).toContain("A1");
    expect(prompt).toContain("plural");
    expect(prompt).toContain("article");
  });
});

describe("formsToStore", () => {
  it("lowercases and removes duplicates, including the tapped spelling", () => {
    const forms = formsToStore("Büchern", buchResult);
    expect(forms).toContain("büchern");
    expect(forms).toContain("buch");
    expect(new Set(forms).size).toBe(forms.length);
    expect(forms.every((f) => f === f.toLowerCase())).toBe(true);
  });
});

describe("resolveLookup", () => {
  it("answers from the cache without calling Claude when one entry matches", async () => {
    const d = deps({ findCached: vi.fn(async () => [buch]) });
    const result = await resolveLookup("Büchern", "Ich lese Büchern vor.", d);
    expect(result).toEqual({ entry: buch, fromCache: true });
    expect(d.askClaude).not.toHaveBeenCalled();
  });

  it("looks the form up in lowercase", async () => {
    const d = deps({ findCached: vi.fn(async () => [buch]) });
    await resolveLookup("Büchern", "", d);
    expect(d.findCached).toHaveBeenCalledWith("büchern");
  });

  it("calls Claude on a miss and stores the answer with its spellings", async () => {
    const d = deps();
    const result = await resolveLookup("Büchern", "Ich lese Büchern vor.", d);
    expect(result).toEqual({ entry: buch, fromCache: false });
    expect(d.askClaude).toHaveBeenCalledOnce();
    expect(d.store).toHaveBeenCalledWith(buchResult, expect.arrayContaining(["büchern", "buch"]));
  });

  it("asks Claude when several cached entries share the spelling", async () => {
    const d = deps({ findCached: vi.fn(async () => [buch, { ...buch, id: "other" }]) });
    await resolveLookup("essen", "Wir essen.", d);
    expect(d.askClaude).toHaveBeenCalledOnce();
  });

  it("does not cache words that are not German", async () => {
    const d = deps({ askClaude: vi.fn(async () => ({ ...buchResult, isGermanWord: false, lemma: "" })) });
    expect(await resolveLookup("table", "", d)).toEqual({ notGerman: true });
    expect(d.store).not.toHaveBeenCalled();
  });
});

describe("newReviewRow", () => {
  it("makes an empty FSRS card that is due now", () => {
    const now = new Date("2026-10-17T10:00:00.000Z");
    const row = newReviewRow("user-1", "word-1", now);
    expect(row).toMatchObject({
      word_id: "word-1",
      user_id: "user-1",
      due: now.toISOString(),
      reps: 0,
      lapses: 0,
      state: 0,
      last_review: null,
    });
  });
});
