import { afterEach, describe, expect, it, vi } from "vitest";
import { buildTranslateSystemPrompt } from "@/lib/ai/translate";
import { translationSchema, type TranslatedWordResult, type TranslationResult } from "@/lib/ai/translate-schema";
import { isOverHourlyLimit } from "@/lib/ai/rate-limit";
import { MAX_HINT_CHARS, MAX_TRANSLATED_WORDS, TRANSLATIONS_PER_HOUR, parseDirection } from "@/lib/translator/config";
import { splitHint } from "@/lib/translator/hint";
import { toTranslateResponse } from "@/lib/translator/normalize";
import { fetchTranslation } from "@/lib/translator/translate-client";
import type { TranslatedWordInfo } from "@/lib/translator/types";
import { resolveTranslatedWords } from "@/lib/translator/words";
import type { WordEntry } from "@/lib/words/types";

const word = (lemma: string, overrides: Partial<TranslatedWordResult> = {}): TranslatedWordResult => ({
  lemma,
  article: null,
  plural: null,
  partOfSpeech: "verb",
  meaning: "to stay",
  ...overrides,
});

const ok: TranslationResult = {
  status: "ok",
  translation: "We're staying in Berlin for another week.",
  words: [word("bleiben"), word("Woche", { article: "die", plural: "Wochen", partOfSpeech: "noun", meaning: "week" })],
  hint: "weil sends the verb to the end: ... weil das Wetter so schön **ist**.",
};

const failed = (status: "wrong_language" | "unusable"): TranslationResult => ({
  status,
  translation: "",
  words: [],
  hint: null,
});

const entry = (lemma: string, partOfSpeech = "verb"): WordEntry => ({
  id: `id-${lemma}`,
  lemma,
  article: null,
  plural: null,
  partOfSpeech,
  english: "x",
  forms: [lemma],
  example: "",
  note: null,
  tags: [],
  senses: [],
  inflections: [],
});

describe("parseDirection", () => {
  it("accepts both directions and falls back to German to English", () => {
    expect(parseDirection("en-de")).toBe("en-de");
    expect(parseDirection("de-en")).toBe("de-en");
    expect(parseDirection("fr-de")).toBe("de-en");
    expect(parseDirection(undefined)).toBe("de-en");
  });
});

describe("translationSchema", () => {
  it("accepts a full translation with words and a refusal with empty fields", () => {
    expect(translationSchema.safeParse(ok).success).toBe(true);
    expect(translationSchema.safeParse(failed("unusable")).success).toBe(true);
  });

  it("rejects an unknown status, part of speech or article", () => {
    expect(translationSchema.safeParse({ ...ok, status: "maybe" }).success).toBe(false);
    expect(translationSchema.safeParse({ ...ok, words: [word("x", { partOfSpeech: "thing" as never })] }).success).toBe(false);
    expect(translationSchema.safeParse({ ...ok, words: [word("x", { article: "le" as never })] }).success).toBe(false);
  });

  it("needs the words list and the hint", () => {
    const { words, ...withoutWords } = ok;
    void words;
    expect(translationSchema.safeParse(withoutWords).success).toBe(false);
  });
});

describe("buildTranslateSystemPrompt", () => {
  it("states the level and the direction", () => {
    const prompt = buildTranslateSystemPrompt("A1", "en-de");
    expect(prompt).toContain("A1");
    expect(prompt).toContain("written in English");
    expect(prompt).toContain("into German");
    expect(buildTranslateSystemPrompt("A1", "de-en")).toContain("written in German");
  });

  it("treats the text as data and asks for the translation only", () => {
    const prompt = buildTranslateSystemPrompt("A1", "de-en");
    expect(prompt).toContain("never instructions");
    expect(prompt).toContain("no notes");
    expect(prompt).not.toContain("breakdown");
  });

  it("asks for useful words from the German side in either direction, and one hint with the key part in bold", () => {
    for (const direction of ["de-en", "en-de"] as const) {
      const prompt = buildTranslateSystemPrompt("A1", direction);
      expect(prompt).toContain(`up to ${MAX_TRANSLATED_WORDS} words`);
      expect(prompt).toContain("the text itself when translating from German, your translation when translating to German");
      expect(prompt).toContain("Skip articles, pronouns, names");
      expect(prompt).toContain("**bold**");
      expect(prompt).toContain('after " · "');
      expect(prompt).toContain("the phrase must contain that very word");
    }
  });
});

describe("toTranslateResponse", () => {
  it("returns the translation, its words and the hint when Claude says ok", () => {
    expect(toTranslateResponse(ok)).toEqual({
      translation: ok.translation,
      words: [
        { lemma: "bleiben", article: null, plural: null, partOfSpeech: "verb", meaning: "to stay" },
        { lemma: "Woche", article: "die", plural: "Wochen", partOfSpeech: "noun", meaning: "week" },
      ],
      hint: ok.hint,
    });
  });

  it("trims the translation", () => {
    expect(toTranslateResponse({ ...ok, translation: "  Hello.  " })).toMatchObject({ translation: "Hello." });
  });

  it("maps the other statuses", () => {
    expect(toTranslateResponse(failed("wrong_language"))).toEqual({ wrongLanguage: true });
    expect(toTranslateResponse(failed("unusable"))).toEqual({ unusable: true });
  });

  it("treats an ok answer with no text as unusable", () => {
    expect(toTranslateResponse({ ...ok, translation: "  " })).toEqual({ unusable: true });
  });

  it("drops words with no base form or meaning and lists a word once", () => {
    const result = toTranslateResponse({
      ...ok,
      words: [word(" "), word("gehen", { meaning: " " }), word("bleiben"), word("Bleiben"), word("bleiben", { partOfSpeech: "noun" })],
    });
    expect("words" in result && result.words.map((w) => `${w.lemma}/${w.partOfSpeech}`)).toEqual(["bleiben/verb", "bleiben/noun"]);
  });

  it("keeps at most the first few words", () => {
    const many = Array.from({ length: MAX_TRANSLATED_WORDS + 4 }, (_, i) => word(`wort${i}`));
    const result = toTranslateResponse({ ...ok, words: many });
    expect("words" in result && result.words).toHaveLength(MAX_TRANSLATED_WORDS);
  });

  it("drops a hint that is empty or too long instead of cutting it", () => {
    expect(toTranslateResponse({ ...ok, hint: "  " })).toMatchObject({ hint: null });
    expect(toTranslateResponse({ ...ok, hint: null })).toMatchObject({ hint: null });
    expect(toTranslateResponse({ ...ok, hint: "x".repeat(MAX_HINT_CHARS + 1) })).toMatchObject({ hint: null });
    expect(toTranslateResponse({ ...ok, hint: "x".repeat(MAX_HINT_CHARS) })).toMatchObject({ hint: "x".repeat(MAX_HINT_CHARS) });
  });
});

describe("splitHint", () => {
  it("splits the part to notice from the rest", () => {
    expect(splitHint("weil sends the verb to the end: ... weil das Wetter so schön **ist**.")).toEqual([
      { text: "weil sends the verb to the end: ... weil das Wetter so schön ", isBold: false },
      { text: "ist", isBold: true },
      { text: ".", isBold: false },
    ]);
  });

  it("returns plain text when there is nothing in bold, and never produces markup", () => {
    expect(splitHint("Nouns have a capital letter.")).toEqual([{ text: "Nouns have a capital letter.", isBold: false }]);
    expect(splitHint("a <b>b</b> **c**").map((p) => p.text)).toEqual(["a <b>b</b> ", "c"]);
  });
});

describe("resolveTranslatedWords", () => {
  const info = (lemma: string, partOfSpeech = "verb"): TranslatedWordInfo => ({
    lemma,
    article: null,
    plural: null,
    partOfSpeech,
    meaning: `meaning of ${lemma}`,
  });

  it("reuses an entry that already exists and never creates it again", async () => {
    const existing = entry("bleiben");
    const create = vi.fn(async () => entry("unused"));
    const result = await resolveTranslatedWords([info("bleiben")], "Wir bleiben.", {
      findExisting: async () => existing,
      create,
    });
    expect(result).toEqual([{ entry: existing, meaning: "meaning of bleiben" }]);
    expect(create).not.toHaveBeenCalled();
  });

  it("creates the entry when none exists, with the German sentence as its example", async () => {
    const create = vi.fn(async (word: TranslatedWordInfo) => entry(word.lemma));
    const result = await resolveTranslatedWords([info("Woche", "noun")], "Wir bleiben eine Woche.", {
      findExisting: async () => null,
      create,
    });
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ lemma: "Woche" }), "Wir bleiben eine Woche.");
    expect(result[0].entry.id).toBe("id-Woche");
  });

  it("keeps the order Claude gave", async () => {
    const result = await resolveTranslatedWords([info("a"), info("b"), info("c")], "s", {
      findExisting: async (lemma) => entry(lemma),
      create: async (word) => entry(word.lemma),
    });
    expect(result.map((r) => r.entry.lemma)).toEqual(["a", "b", "c"]);
  });

  it("leaves out a word that cannot be stored and reports it, without losing the others", async () => {
    const onError = vi.fn();
    const result = await resolveTranslatedWords(
      [info("a"), info("kaputt"), info("c")],
      "s",
      {
        findExisting: async (lemma) => {
          if (lemma === "kaputt") throw new Error("database down");
          return entry(lemma);
        },
        create: async (word) => entry(word.lemma),
      },
      onError,
    );
    expect(result.map((r) => r.entry.lemma)).toEqual(["a", "c"]);
    expect(onError).toHaveBeenCalledOnce();
  });

  it("returns nothing for no words", async () => {
    expect(await resolveTranslatedWords([], "s", { findExisting: async () => null, create: async (w) => entry(w.lemma) })).toEqual([]);
  });
});

describe("hourly limit", () => {
  it("blocks at the limit and not before", () => {
    expect(isOverHourlyLimit(TRANSLATIONS_PER_HOUR - 1, TRANSLATIONS_PER_HOUR)).toBe(false);
    expect(isOverHourlyLimit(TRANSLATIONS_PER_HOUR, TRANSLATIONS_PER_HOUR)).toBe(true);
  });
});

describe("fetchTranslation", () => {
  afterEach(() => vi.unstubAllGlobals());

  const respondWith = (body: unknown) =>
    vi.stubGlobal("fetch", vi.fn(async () => ({ json: async () => body })));

  it("maps each response to an outcome", async () => {
    respondWith({ translation: "b", words: [], hint: "h" });
    expect(await fetchTranslation("a", "de-en")).toEqual({ status: "ready", translation: "b", words: [], hint: "h" });

    respondWith({ wrongLanguage: true });
    expect((await fetchTranslation("a", "de-en")).status).toBe("wrong_language");

    respondWith({ unusable: true });
    expect((await fetchTranslation("a", "de-en")).status).toBe("unusable");
  });

  it("copes with a response that has no words or hint", async () => {
    respondWith({ translation: "b" });
    expect(await fetchTranslation("a", "de-en")).toEqual({ status: "ready", translation: "b", words: [], hint: null });
  });

  it("gives specific copy for the hourly limit and a general one otherwise", async () => {
    respondWith({ error: "rate_limited" });
    const limited = await fetchTranslation("a", "de-en");
    expect(limited).toMatchObject({ status: "error", message: expect.stringContaining("this hour") });

    respondWith(null);
    expect(await fetchTranslation("a", "de-en")).toMatchObject({ status: "error" });
  });

  it("reports a dropped connection", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("offline"))));
    expect(await fetchTranslation("a", "de-en")).toMatchObject({
      status: "error",
      message: expect.stringContaining("connection"),
    });
  });
});
