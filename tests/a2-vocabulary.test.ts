import { describe, expect, it } from "vitest";
import a1Json from "@/content/a1/vocabulary.json";
import a2Gaps from "@/content/a2/vocabulary-gaps.json";
import a2Json from "@/content/a2/vocabulary.json";
import type { Vocabulary, VocabularyGaps } from "@/lib/content/vocabulary-schema";
import { buildA1Quiz, type A1Source } from "@/lib/quiz/a1-questions";
import { typeOf } from "@/lib/vocabulary/browse";

const a1 = a1Json as Vocabulary;
const a2 = a2Json as Vocabulary;
const gaps = (a2Gaps as VocabularyGaps).gaps;

function sources(): A1Source[] {
  return a2.items.map((item) => {
    const entry = item.entry ? (a2.spellings[item.spelling!]?.find((e) => e.lemma === item.entry!.lemma && e.partOfSpeech === item.entry!.partOfSpeech) ?? null) : null;
    return { item, entry, gap: gaps[item.id] ?? null, type: typeOf(item.entry?.partOfSpeech ?? null) };
  });
}

describe("the A2 word list", () => {
  it("only has words that the A1 list does not", () => {
    const a1Ids = new Set(a1.items.map((item) => item.id));
    expect(a2.items.filter((item) => a1Ids.has(item.id))).toEqual([]);
  });

  it("is not empty and every item is taught by an A2 lesson", () => {
    expect(a2.items.length).toBeGreaterThan(300);
    expect(a2.items.every((item) => item.source === "lesson" && item.firstLesson?.startsWith("a2-"))).toBe(true);
  });

  it("builds quiz questions from a round of its words", () => {
    const pool = sources();
    const questions = buildA1Quiz(pool.slice(0, 20), pool, () => 0.3);
    expect(questions.length).toBeGreaterThanOrEqual(15);
    expect(questions.every((question) => question.a1 && pool.some((source) => source.item.id === question.a1!.itemId))).toBe(true);
  });
});
