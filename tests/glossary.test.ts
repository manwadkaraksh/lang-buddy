import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Lesson } from "@/lib/content/schema";
import { assignTerms, GLOSSARY, stepTextBlocks } from "@/lib/glossary/glossary";
import { EMPTY_MEMORY, learnedTerms, MAX_SHOWS, parseMemory, withOpened, withShown } from "@/lib/glossary/memory";

const termsIn = (map: Map<string, { text: string; termId?: string }[]>) =>
  [...map.values()].flatMap((parts) => parts.filter((p) => p.termId).map((p) => `${p.termId}:${p.text}`));

describe("the glossary file", () => {
  it("has unique ids, and no word that belongs to two terms", () => {
    expect(new Set(GLOSSARY.map((t) => t.id)).size).toBe(GLOSSARY.length);
    const all = GLOSSARY.flatMap((t) => t.matches.map((m) => m.toLowerCase()));
    expect(new Set(all).size).toBe(all.length);
  });

  it("gives every term a short meaning and an example in German and English", () => {
    for (const term of GLOSSARY) {
      expect(term.meaning.length, term.id).toBeGreaterThan(20);
      expect(term.meaning.length, term.id).toBeLessThan(260);
      expect(term.example.de && term.example.en, term.id).toBeTruthy();
    }
  });
});

describe("choosing which words become terms", () => {
  it("marks a term only the first time it appears in a step, across blocks, in reading order", () => {
    const result = assignTerms([
      { key: "a", text: "The accusative marks the object. Accusative again." },
      { key: "b", text: "In the accusative, only masculine changes. The dative is next." },
    ]);
    expect(termsIn(result)).toEqual(["accusative:accusative", "dative:dative"]);
    expect(result.get("a")!.map((p) => p.text).join("")).toBe("The accusative marks the object. Accusative again.");
  });

  it("matches whole words only, any capitalisation, and the longest phrase first", () => {
    expect(termsIn(assignTerms([{ key: "a", text: "The past participle ends in -t. Accusatively speaking, no stemming." }]))).toEqual(["participle:past participle"]);
    expect(termsIn(assignTerms([{ key: "a", text: "Articles and PLURAL forms" }]))).toEqual(["article:Articles", "plural:PLURAL"]);
  });

  it("matches Perfekt only as the German word with its capital", () => {
    expect(termsIn(assignTerms([{ key: "a", text: "Use the Perfekt. perfekt is not it." }]))).toEqual(["perfekt:Perfekt"]);
  });

  it("leaves out terms the learner has learned", () => {
    const text = "The dative and the accusative.";
    expect(termsIn(assignTerms([{ key: "a", text }], new Set(["dative"])))).toEqual(["accusative:accusative"]);
  });

  it("returns the text unchanged when nothing matches", () => {
    const result = assignTerms([{ key: "a", text: "Nothing to see here." }]);
    expect(result.get("a")).toEqual([{ text: "Nothing to see here." }]);
  });
});

describe("what the browser remembers", () => {
  it("stops underlining a term once it was opened or shown often enough", () => {
    let memory = EMPTY_MEMORY;
    memory = withOpened(memory, "dative");
    for (let i = 0; i < MAX_SHOWS; i += 1) memory = withShown(memory, ["article", "article"]);
    expect([...learnedTerms(memory)].sort()).toEqual(["article", "dative"]);
    expect(learnedTerms(withShown(EMPTY_MEMORY, ["plural"])).size).toBe(0);
  });

  it("survives empty, broken or odd stored values", () => {
    expect(parseMemory(null)).toEqual(EMPTY_MEMORY);
    expect(parseMemory("{not json")).toEqual(EMPTY_MEMORY);
    expect(parseMemory(JSON.stringify({ opened: ["x", 3], shows: { a: 2, b: "no" } }))).toEqual({ opened: ["x"], shows: { a: 2 } });
  });
});

describe("the course text", () => {
  const folder = join(process.cwd(), "content", "a1", "lessons");
  const lessons = readdirSync(folder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => Lesson.parse(JSON.parse(readFileSync(join(folder, name), "utf-8"))));

  it("finds grammar words in the explanations, never more than once per term in a step", () => {
    let steps = 0;
    for (const lesson of lessons) {
      for (const step of lesson.steps) {
        const found = termsIn(assignTerms(stepTextBlocks(step)));
        const ids = found.map((f) => f.split(":")[0]);
        expect(new Set(ids).size, `${step.id}`).toBe(ids.length);
        if (found.length > 0) steps += 1;
      }
    }
    expect(steps).toBeGreaterThan(80);
  });

  it("every block key is unique within a step, so each block gets its own pieces", () => {
    for (const lesson of lessons) {
      for (const step of lesson.steps) {
        const keys = stepTextBlocks(step).map((b) => b.key);
        expect(new Set(keys).size, step.id).toBe(keys.length);
      }
    }
  });
});
