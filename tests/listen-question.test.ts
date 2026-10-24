import { describe, expect, it } from "vitest";
import { speakerClipHash } from "@/lib/audio/clip-key";
import { collectCourseClips } from "@/lib/audio/course-clips";
import { correctAnswerText, isCorrect } from "@/lib/content/check-answer";
import { Lesson, Question } from "@/lib/content/schema";
import { checkStoredAnswer } from "@/lib/learn/saved-answer";

const listen = Question.parse({
  kind: "listen",
  id: "t.q1",
  q: "Which greeting did you hear?",
  audio: { text: "Guten Morgen!" },
  options: ["Guten Abend", "Guten Morgen", "Gute Nacht"],
  answer: 1,
  why: "Morgen means morning.",
});

describe("listen questions", () => {
  it("default to German options and the narrator's voice", () => {
    expect(listen.kind === "listen" && listen.optionsAre).toBe("de");
    expect(listen.kind === "listen" && listen.audio.who).toBe("narrator");
  });

  it("are scored like a choice question, and an English-meaning one is allowed", () => {
    expect(isCorrect(listen, { kind: "choice", index: 1 })).toBe(true);
    expect(isCorrect(listen, { kind: "choice", index: 0 })).toBe(false);
    expect(isCorrect(listen, { kind: "typed", text: "Guten Morgen" })).toBe(false);
    expect(correctAnswerText(listen)).toBeNull();
    const meaning = Question.parse({ ...listen, optionsAre: "en", options: ["Good evening", "Good morning"], answer: 1 });
    expect(meaning.kind === "listen" && meaning.optionsAre).toBe("en");
  });

  it("is checked on the server from the lesson's own answer key", () => {
    const lesson = {
      steps: [{ type: "quiz", id: "s", title: "Quiz", questions: [listen] }],
    } as unknown as Lesson;
    expect(checkStoredAnswer(lesson, "t.q1", { kind: "choice", index: 1 })?.correct).toBe(true);
    expect(checkStoredAnswer(lesson, "t.q1", { kind: "choice", index: 2 })?.correct).toBe(false);
  });

  it("need at least two options", () => {
    expect(() => Question.parse({ ...listen, options: ["Only one"] })).toThrow();
  });

  it("have their audio made by the course build, in the speaker's voice", () => {
    const lesson = {
      words: [],
      steps: [{ type: "quiz", id: "s", title: "Quiz", questions: [Question.parse({ ...listen, audio: { text: "Servus, Maya!", who: "lena" } })] }],
    } as unknown as Lesson;
    const clips = collectCourseClips([lesson], []);
    expect(clips).toHaveLength(1);
    expect(clips[0].text).toBe("Servus, Maya!");
    expect(speakerClipHash(clips[0].speaker, clips[0].text)).toBe(speakerClipHash({ who: "lena" }, "Servus, Maya!"));
  });
});
