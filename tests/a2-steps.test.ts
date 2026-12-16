import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import castJson from "@/content/a2/cast.json";
import previewJson from "@/content/dev/a2-steps-preview.json";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import { skillLabel, stepHint } from "@/components/learn/player/player-copy";
import { Cast } from "@/lib/content/course-schema";
import { allExerciseQuestions, exerciseAsQuestion, TRUE_FALSE } from "@/lib/content/exercise";
import { getAllLessonIds, getLesson } from "@/lib/content/load";
import { getPicture } from "@/lib/content/pictures";
import { allQuestions } from "@/lib/content/player-reducer";
import { Lesson } from "@/lib/content/schema";
import { countWords, splitArticle, wordTargetText } from "@/lib/content/your-turn";
import { answersForPlayer, checkStoredAnswer, scoreFromStored } from "@/lib/learn/saved-answer";

const lesson = Lesson.parse(previewJson);
const cast = Cast.parse(castJson);
const render = (initialStep: number) => renderToStaticMarkup(createElement(LessonPlayer, { lesson, cast, initialStep }));

describe("exercise questions", () => {
  it("turns a true/false statement into a richtig/falsch choice with the right index", () => {
    const yes = exerciseAsQuestion({ kind: "trueFalse", id: "x.q1", statement: "Das ist so.", answer: true, why: "w" });
    const no = exerciseAsQuestion({ kind: "trueFalse", id: "x.q2", statement: "Das ist so.", answer: false, why: "w" });
    expect(yes.options).toEqual([...TRUE_FALSE]);
    expect(yes.answer).toBe(0);
    expect(no.answer).toBe(1);
  });

  it("are saved and checked on the server like quiz answers", () => {
    const [first] = allExerciseQuestions(lesson);
    expect(checkStoredAnswer(lesson, first.id, { kind: "choice", index: first.answer })?.correct).toBe(true);
    expect(checkStoredAnswer(lesson, first.id, { kind: "choice", index: (first.answer + 1) % first.options.length })?.correct).toBe(false);
    expect(answersForPlayer(lesson, { [first.id]: { kind: "choice", index: 0, correct: true } })).toHaveProperty(first.id);
  });

  it("never count towards the lesson score", () => {
    expect(allQuestions(lesson)).toHaveLength(0);
    const stored = Object.fromEntries(allExerciseQuestions(lesson).map((q) => [q.id, { correct: true }]));
    expect(scoreFromStored(lesson, stored)).toBe(0);
  });
});

describe("your-turn helpers", () => {
  it("counts words between spaces", () => {
    expect(countWords("")).toBe(0);
    expect(countWords("  Liebe Mia,\nich heiße Priya.  ")).toBe(5);
    expect(countWords("E-Mail")).toBe(1);
  });

  it("writes the word target line", () => {
    expect(wordTargetText(1)).toBe("1 word");
    expect(wordTargetText(34, { min: 30, max: 40 })).toBe("34 words · aim for 30 to 40");
  });

  it("splits a leading article off for the pill", () => {
    expect(splitArticle("die Tafel")).toEqual({ article: "die", rest: "Tafel" });
    expect(splitArticle("Hast du Zeit?")).toEqual({ article: null, rest: "Hast du Zeit?" });
  });

  it("labels the skill in German, with the exam part", () => {
    expect(skillLabel("lesen", "Teil 4")).toBe("Lesen · Teil 4");
    expect(skillLabel("bild")).toBe("Bild beschreiben");
  });

  it("never repeats the skill in a step's exam part, so the label never reads Lesen · Lesen Teil 2", () => {
    const parts = getAllLessonIds("a2").flatMap((id) => (getLesson(id)?.steps ?? []).flatMap((step) => ("part" in step && step.part ? [`${id}: ${step.part}`] : [])));
    expect(parts.length).toBeGreaterThan(0);
    expect(parts.filter((part) => !/: Teil \d$/.test(part))).toEqual([]);
  });
});

describe("the A2 steps render", () => {
  it.each(lesson.steps.map((step, index) => [step.id, index] as const))("renders %s with its hint", (_id, index) => {
    const html = render(index);
    expect(html).toContain(lesson.steps[index].title);
    expect(stepHint(lesson, lesson.steps[index])).not.toBe("");
  });

  it("hides the listening transcript until it is asked for", () => {
    const html = render(lesson.steps.findIndex((s) => s.type === "exercise" && s.source.kind === "listen"));
    expect(html).toContain("Show the transcript");
    expect(html).not.toContain("Ich bin in Dubai umgestiegen");
  });

  it("shows the photo with its credit and numbered spots for Bild beschreiben", () => {
    const html = render(lesson.steps.findIndex((s) => s.type === "yourTurn" && s.skill === "bild"));
    const picture = getPicture("classroom-lesson")!;
    expect(html).toContain(picture.author);
    expect(html).toContain("CC BY-SA 4.0");
    expect(html).toContain('aria-label="Spot 1"');
    expect(html).toContain("You&#x27;ve opened 0 of 9");
  });

  it("keeps the model answer hidden and says the draft is not saved", () => {
    const html = render(lesson.steps.findIndex((s) => s.type === "yourTurn" && s.skill === "schreiben"));
    expect(html).toContain("Show a model answer");
    expect(html).not.toContain("Liebe Mia,");
    expect(html).toContain("It isn&#x27;t saved or sent anywhere");
  });
});
