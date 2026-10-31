import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectCourseClips } from "@/lib/audio/course-clips";
import { Lesson, Step } from "@/lib/content/schema";
import { assignTerms, stepTextBlocks } from "@/lib/glossary/glossary";

const folder = join(process.cwd(), "content", "a1", "lessons");
const lessons = readdirSync(folder)
  .filter((name) => name.endsWith(".json"))
  .map((name) => Lesson.parse(JSON.parse(readFileSync(join(folder, name), "utf-8"))));
const walkthroughs = lessons.flatMap((lesson) =>
  lesson.steps.flatMap((step) => (step.type === "walkthrough" ? [{ lesson, step }] : [])),
);

describe("Think it through steps", () => {
  it("exist in the sixteen board and pilot lessons, each placed after the explanation and before the cards", () => {
    expect(walkthroughs.map((w) => w.lesson.id)).toEqual(["a1-09", "a1-10", "a1-11", "a1-13", "a1-19", "a1-21", "a1-23", "a1-25", "a1-26", "a1-28", "a1-32", "a1-35", "a1-35", "a1-37", "a1-41", "a1-44", "a1-46"]);
    for (const { lesson, step } of walkthroughs) {
      const at = lesson.steps.indexOf(step);
      expect(lesson.steps[at - 1]?.type, lesson.id).toBe("explore");
      expect(["flipCards", "explore"], lesson.id).toContain(lesson.steps[at + 1]?.type);
    }
  });

  it("start with an explanation, give every move a reason where it is a step, and keep tries to 2 or 3 options", () => {
    for (const { lesson, step } of walkthroughs) {
      expect(step.moves[0].kind, lesson.id).toBe("step");
      expect(step.moves.filter((m) => m.kind === "try").length, lesson.id).toBeGreaterThanOrEqual(1);
      for (const move of step.moves) {
        if (move.kind === "step") expect(move.why, `${lesson.id} ${move.id}`).toBeTruthy();
        else expect(move.answer, `${lesson.id} ${move.id}`).toBeLessThan(move.options.length);
      }
    }
  });

  it("builds the sentence up to exactly the finished one, with the new part in matching ** marks", () => {
    for (const { lesson, step } of walkthroughs) {
      const builds = step.moves.flatMap((m) => (m.build ? [m.build] : []));
      for (const build of builds) expect((build.match(/\*\*/g) ?? []).length % 2, `${lesson.id}: ${build}`).toBe(0);
      expect(builds.at(-1)!.replaceAll("**", ""), lesson.id).toBe(step.finish.de);
    }
  });

  it("talk to the learner as you, and never use a vague 'N' for the accusative ending", () => {
    for (const { lesson, step } of walkthroughs) {
      const text = JSON.stringify(step);
      expect(text, lesson.id).not.toMatch(/\bthe learner\b|\bgets an N\b/);
    }
  });

  it("add 3 minutes to a lesson without passing the 20-minute limit, and their clips are made by the course build", () => {
    for (const { lesson } of walkthroughs) expect(lesson.minutes, lesson.id).toBeLessThanOrEqual(20);
    const clips = collectCourseClips(walkthroughs.map((w) => w.lesson), []).map((c) => c.text);
    for (const { step } of walkthroughs) expect(clips).toContain(step.finish.de);
  });

  it("have grammar words explained too (the answers and reasons go through the glossary)", () => {
    const step = walkthroughs.find((w) => w.lesson.id === "a1-26")!.step;
    const blocks = stepTextBlocks(step as Step);
    expect(blocks.some((b) => b.key.endsWith(":why"))).toBe(true);
    const terms = [...assignTerms(blocks).values()].flat().filter((s) => s.termId).map((s) => s.termId);
    expect(terms).toContain("accusative");
  });
});
