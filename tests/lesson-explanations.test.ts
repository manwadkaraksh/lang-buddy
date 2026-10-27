import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DIR = join(process.cwd(), "content", "a1", "lessons");

type Q = { id: string; kind: string; options?: string[]; answer?: number; whyNot?: string[]; explain?: string };

const questions = readdirSync(DIR)
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => {
    const lesson = JSON.parse(readFileSync(join(DIR, file), "utf8")) as { steps: { type: string; questions?: Q[] }[] };
    return lesson.steps.filter((step) => step.type === "quiz").flatMap((step) => step.questions ?? []);
  });

type Move = { id: string; kind: string; options?: string[]; answer?: number; whyNot?: string[] };

const tryMoves = readdirSync(DIR)
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => {
    const lesson = JSON.parse(readFileSync(join(DIR, file), "utf8")) as { steps: { type: string; moves?: Move[] }[] };
    return lesson.steps.filter((step) => step.type === "walkthrough").flatMap((step) => step.moves ?? []);
  })
  .filter((move) => move.kind === "try");

describe("walkthrough try moves", () => {
  it("has a whyNot line for every wrong option, empty for the right one", () => {
    expect(tryMoves.length).toBeGreaterThan(0);
    for (const move of tryMoves) {
      expect(move.whyNot, move.id).toHaveLength(move.options?.length ?? -1);
      move.whyNot?.forEach((line, index) => {
        if (index === move.answer) expect(line, move.id).toBe("");
        else expect(line.trim(), `${move.id} option ${index}`).not.toBe("");
      });
    }
  });
});

describe("quiz explanations", () => {
  it("has a whyNot line for every option, empty for the right one", () => {
    for (const question of questions.filter((q) => q.whyNot)) {
      expect(question.whyNot, question.id).toHaveLength(question.options?.length ?? -1);
      expect(question.whyNot?.[question.answer ?? -1], question.id).toBe("");
      question.whyNot?.forEach((line, index) => {
        if (index !== question.answer) expect(line.trim(), `${question.id} option ${index}`).not.toBe("");
      });
    }
  });

  it("keeps an explain to a few sentences", () => {
    for (const question of questions.filter((q) => q.explain)) expect(question.explain!.length, question.id).toBeLessThan(420);
  });
});
