import { describe, expect, it } from "vitest";
import { getAllLessonIds, getLesson } from "@/lib/content/load";
import { buildNoteQuizSystemPrompt } from "@/lib/ai/write-note-quiz";
import { buildQuizSystemPrompt } from "@/lib/ai/write-quiz";
import { describePronoun, tableQuestions } from "@/lib/quiz/note-questions";
import type { Note } from "@/lib/notes/types";

const questions = getAllLessonIds().flatMap((id) => {
  const lesson = getLesson(id);
  if (!lesson) throw new Error(`missing lesson ${id}`);
  return lesson.steps.flatMap((step) => (step.type === "quiz" ? step.questions.map((question) => ({ lesson: id, question })) : []));
});

const plain = (text: string) => text.toLowerCase().replace(/[!?.,]/g, "").trim();

describe("listening questions give a hint instead of the answer", () => {
  const listening = questions.flatMap(({ lesson, question }) => (question.kind === "listen" ? [{ lesson, question }] : []));

  it("exist in the course (so the checks below are not empty)", () => {
    expect(listening.length).toBeGreaterThan(30);
  });

  it("have a hint whenever the German audio text is itself one of the options", () => {
    for (const { lesson, question } of listening) {
      if (question.options.some((option) => plain(option) === plain(question.audio.text))) {
        expect(question.hint, `${lesson} ${question.id} would give its answer away when the text is shown`).toBeTruthy();
      }
    }
  });

  it("never put the German audio text inside a hint", () => {
    for (const { lesson, question } of listening) {
      if (question.hint) {
        expect(plain(question.hint), `${lesson} ${question.id}`).not.toContain(plain(question.audio.text));
      }
    }
  });

  it("never tell a reader who cannot listen to listen", () => {
    for (const { question } of listening) {
      if (question.hint) expect(question.hint.toLowerCase()).not.toMatch(/\b(listen|hear|sound)/);
    }
  });
});

describe("a pronoun that could mean several people says which one", () => {
  const SAME_SPELLING = /\b(sie|ihr)\b|(?:^|[.?!:→]\s*)(Sie|Ihr)\b/;
  const MEANINGS = /\((?:[^)]*\b)?(she|they|you all|formal|her|it|your|you)\b[^)]*\)/i;

  it("is marked in every typed question that fills a gap next to a pronoun that could be several people", () => {
    for (const { lesson, question } of questions) {
      if (question.kind !== "typed" || !question.q.includes("___")) continue;
      // A capital Sie or Ihr in the middle of a sentence is always the formal "you"; the open cases are sie and ihr in small
      // letters, and Sie or Ihr at the start of a sentence.
      if (!SAME_SPELLING.test(question.q)) continue;
      expect(question.q, `${lesson} ${question.id}`).toMatch(MEANINGS);
    }
  });

  it("is marked on the options of the listening question that mixes du and ihr", () => {
    const hits = questions.filter(({ question }) => question.kind === "listen" && question.options.some((option) => option.startsWith("ihr kocht")));
    expect(hits.length).toBe(1);
    const options = (hits[0].question as { options: string[] }).options;
    expect(options.find((option) => option.startsWith("ihr kocht"))).toContain("you all");
    expect(options.find((option) => option.startsWith("du kochst"))).toContain("(you)");
  });

  it("is spelled out in a conjugation question from a note", () => {
    expect(describePronoun("ihr")).toBe("ihr (you all)");
    expect(describePronoun("sie/Sie")).toContain("they");
    expect(describePronoun("sie/Sie")).toContain("formal");
    expect(describePronoun("du")).toBe("du");
    const note = {
      id: "n1",
      title: "Conjugation of wohnen",
      topic: "Verbs",
      examples: [],
      body: [
        "| | Present |",
        "|---|---|",
        "| ich | wohne |",
        "| du | wohnst |",
        "| er/sie/es | wohnt |",
        "| wir | wohnen |",
        "| ihr | wohnt |",
        "| sie/Sie | wohnen |",
      ].join("\n"),
    } as unknown as Note;
    const sentences = tableQuestions(note, 6, () => 0.5).map((question) => question.sentence);
    expect(sentences.length).toBeGreaterThan(0);
    for (const sentence of sentences) {
      if (sentence.startsWith("ihr")) expect(sentence).toContain("you all");
      if (/^sie/i.test(sentence)) expect(sentence).toMatch(/they/);
    }
  });

  it("is something both Practice prompts tell Claude about", () => {
    expect(buildQuizSystemPrompt("A1")).toMatch(/sie, Sie, ihr, Ihr/);
    expect(buildNoteQuizSystemPrompt("A1")).toMatch(/sie, Sie, ihr, Ihr/);
  });
});
