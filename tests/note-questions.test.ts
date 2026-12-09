import { describe, expect, it } from "vitest";
import { buildNoteQuiz, QuizRateLimitedError } from "@/lib/quiz/build-note-quiz";
import {
  blankOut,
  buildTopicQuestions,
  isNoteQuizzable,
  parseConjugationTable,
  planTopicNotes,
  type ClaudeTopicQuestion,
  describePronoun,
  tableQuestions,
} from "@/lib/quiz/note-questions";
import { weakTopicInsight } from "@/lib/progress/insight";
import { topicAvailability } from "@/lib/quiz/targets";
import type { Note } from "@/lib/notes/types";

const TABLE = [
  "| | Present | Simple past | Perfect | Future |",
  "| --- | --- | --- | --- | --- |",
  "| ich | gehe | ging | bin gegangen | werde gehen |",
  "| du | gehst | gingst | bist gegangen | wirst gehen |",
  "| er/sie/es | geht | ging | ist gegangen | wird gehen |",
  "| wir | gehen | gingen | sind gegangen | werden gehen |",
  "| ihr | geht | gingt | seid gegangen | werdet gehen |",
  "| sie/Sie | gehen | gingen | sind gegangen | werden gehen |",
].join("\n");

let counter = 0;
function note(overrides: Partial<Note> = {}): Note {
  counter += 1;
  return {
    id: `00000000-0000-4000-8000-${String(counter).padStart(12, "0")}`,
    title: "A note",
    rule: "A rule.",
    body: "",
    examples: [],
    exceptions: "",
    topic: "Cases",
    tags: [],
    written: [],
    lessonKey: null,
    lessonNumber: null,
    moduleNumber: null,
    isSystem: true,
    origin: "lesson",
    addedAt: "2026-10-01T10:00:00Z",
    updatedAt: "2026-10-01T10:00:00Z",
    ...overrides,
  };
}

const conjugation = () => note({ title: "Conjugation of gehen", topic: "Verbs", body: TABLE });
const accusative = () =>
  note({
    title: "The accusative",
    examples: [
      { german: "Ich sehe den Mann.", english: "I see the man." },
      { german: "Ich habe einen Hund.", english: "I have a dog." },
    ],
  });

describe("parseConjugationTable", () => {
  it("reads the tutor's table", () => {
    const table = parseConjugationTable(TABLE);
    expect(table?.tenses).toEqual(["Present", "Simple past", "Perfect", "Future"]);
    expect(table?.rows).toHaveLength(6);
    expect(table?.rows[1]).toEqual({ pronoun: "du", cells: ["gehst", "gingst", "bist gegangen", "wirst gehen"] });
  });

  it("copes with bold marks and text around the table", () => {
    const body = `Here you go.\n\n${TABLE.replace("gehe", "**gehe**")}\n\nNote the auxiliary.`;
    expect(parseConjugationTable(body)?.rows[0].cells[0]).toBe("gehe");
  });

  it("ignores other tables and plain text", () => {
    expect(parseConjugationTable("| German | English | Details |\n| --- | --- | --- |\n| Tisch | table | der |")).toBeNull();
    expect(parseConjugationTable("Just some words.")).toBeNull();
  });
});

describe("isNoteQuizzable", () => {
  it("needs an example or a conjugation table", () => {
    expect(isNoteQuizzable(accusative())).toBe(true);
    expect(isNoteQuizzable(conjugation())).toBe(true);
    expect(isNoteQuizzable(note({ body: "Only words." }))).toBe(false);
  });
});

describe("tableQuestions", () => {
  it("asks for a cell of the table and offers other cells of the same table as wrong options", () => {
    const questions = tableQuestions(conjugation(), 4, () => 0.4);
    expect(questions).toHaveLength(4);
    for (const question of questions) {
      expect(question.kind).toBe("note_blank");
      expect(question.topic).toBe("Verbs");
      expect(question.sentence.endsWith("___")).toBe(true);
      expect(question.hint).toMatch(/ of gehen$/);
      expect(question.options).toHaveLength(4);
      expect(new Set(question.options).size).toBe(4);
      expect(question.options).toContain(question.answer);
      // The answer really is the table cell for that person and tense.
      const [pronoun] = question.sentence.split(" ___");
      const tense = question.hint.replace(" of gehen", "");
      const table = parseConjugationTable(TABLE)!;
      // The sentence shows the pronoun with what it means ("ihr (you all)"), so find the row by that.
      const row = table.rows.find((candidate) => describePronoun(candidate.pronoun) === pronoun)!;
      expect(row.cells[table.tenses.indexOf(tense)]).toBe(question.answer);
    }
  });

  it("never offers the answer's own text twice (wir gehen and sie/Sie gehen are the same form)", () => {
    for (let seed = 0; seed < 20; seed++) {
      let state = seed + 1;
      const random = () => ((state = (state * 48271) % 2147483647) / 2147483647);
      for (const question of tableQuestions(conjugation(), 4, random)) {
        expect(question.options.filter((option) => option === question.answer)).toHaveLength(1);
      }
    }
  });

  it("gives nothing for a note without a table", () => {
    expect(tableQuestions(accusative(), 4)).toEqual([]);
  });
});

describe("blankOut", () => {
  it("leaves a gap where a whole word occurs exactly once", () => {
    expect(blankOut("Ich sehe den Mann.", "den")).toBe("Ich sehe ___ Mann.");
    expect(blankOut("Ich habe einen Hund.", "einen")).toBe("Ich habe ___ Hund.");
  });

  it("refuses an answer that is not in the sentence", () => {
    expect(blankOut("Ich sehe den Mann.", "dem")).toBeNull();
    expect(blankOut("Ich sehe den Mann.", "")).toBeNull();
  });

  it("refuses part of a word and a word that occurs twice", () => {
    expect(blankOut("Ich sehe den Mann.", "ehe")).toBeNull();
    expect(blankOut("Der Mann sieht den Mann.", "Mann")).toBeNull();
  });

  it("is exact about capital letters and umlauts", () => {
    expect(blankOut("Ich trinke Bier.", "bier")).toBeNull();
    expect(blankOut("Wir spielen für dich.", "für")).toBe("Wir spielen ___ dich.");
  });
});

describe("planTopicNotes and buildTopicQuestions", () => {
  const written = (overrides: Partial<ClaudeTopicQuestion> = {}): ClaudeTopicQuestion => ({
    noteIndex: 0,
    format: "gap",
    prompt: "Fill the gap",
    german: null,
    sentence: "Wir sehen den Lehrer.",
    english: "We see the teacher.",
    answer: "den",
    wrongOptions: ["dem", "der", "das"],
    wrongNotes: ["dem is dative.", "der is nominative.", "das is neuter."],
    explanation: "Lehrer is masculine, and the object takes den.",
    ...overrides,
  });

  it("shares the questions out among the notes", () => {
    const first = accusative();
    const second = note({ examples: [{ german: "Er hilft dem Mann.", english: "He helps the man." }] });
    const plan = planTopicNotes([first, second], 5, () => 0.5);
    expect(plan.map((entry) => entry.wanted).sort()).toEqual([2, 3]);
    expect(plan.map((entry) => entry.index).sort()).toEqual([0, 1]);
  });

  it("builds a gap question from a new sentence and keeps the note on each wrong option", () => {
    const plan = planTopicNotes([accusative()], 3, () => 0.5);
    const [question] = buildTopicQuestions(plan, [written()], () => 0.5);
    expect(question.sentence).toBe("Wir sehen ___ Lehrer.");
    expect(question.answer).toBe("den");
    expect(question.options).toHaveLength(4);
    expect(question.optionNotes?.dem).toBe("dem is dative.");
    expect(question.topic).toBe("Cases");
  });

  it("drops a gap sentence that is one of the note's own examples", () => {
    const plan = planTopicNotes([accusative()], 3, () => 0.5);
    expect(buildTopicQuestions(plan, [written({ sentence: "Ich sehe den Mann.", answer: "den" })])).toEqual([]);
  });

  it("drops a gap whose answer is not a single whole word of the sentence", () => {
    const plan = planTopicNotes([accusative()], 3, () => 0.5);
    expect(buildTopicQuestions(plan, [written({ answer: "dem" })])).toEqual([]);
  });

  it("builds a situation question with no gap and drops one with too few wrong options", () => {
    const plan = planTopicNotes([accusative()], 3, () => 0.5);
    const situation = written({ format: "situation", prompt: "It is your friend's birthday. What do you say?", sentence: null, english: null, answer: "Alles Gute zum Geburtstag!", wrongOptions: ["Gute Nacht!", "Gute Besserung!", "Viel Glück!"], wrongNotes: ["", "", ""] });
    const [question] = buildTopicQuestions(plan, [situation, written({ format: "translate", prompt: "x", wrongOptions: ["a"] })], () => 0.5);
    expect(question.prompt).toBe("It is your friend's birthday. What do you say?");
    expect(question.format).toBe("situation");
    expect(question.optionNotes).toBeUndefined();
  });

  it("drops a question for a note that was not asked about", () => {
    const plan = planTopicNotes([accusative()], 3, () => 0.5);
    expect(buildTopicQuestions(plan, [written({ noteIndex: 7 })])).toEqual([]);
  });
});

describe("buildNoteQuiz", () => {
  const asks = async () => [] as never[];

  it("fills a table-only quiz without calling Claude", async () => {
    let called = false;
    const quiz = await buildNoteQuiz({
      notes: [conjugation()],
      count: 10,
      writeQuestions: async () => {
        called = true;
        return [];
      },
    });
    expect(called).toBe(false);
    expect(quiz.questions.length).toBeGreaterThan(0);
    expect(quiz.questions.map((q) => q.id)).toEqual(quiz.questions.map((_, i) => `q${i + 1}`));
    expect(quiz.problem).toBeNull();
  });

  it("keeps the table questions when the sentence questions are blocked by the hourly limit", async () => {
    const quiz = await buildNoteQuiz({
      notes: [conjugation(), accusative().examples.length ? { ...accusative(), topic: "Verbs" } : accusative()],
      count: 10,
      writeQuestions: async () => {
        throw new QuizRateLimitedError();
      },
    });
    expect(quiz.problem).toBe("rate_limited");
    expect(quiz.questions.length).toBeGreaterThan(0);
  });

  it("reports a failed Claude call and returns no sentence questions", async () => {
    const quiz = await buildNoteQuiz({
      notes: [accusative()],
      count: 10,
      writeQuestions: async () => {
        throw new Error("boom");
      },
    });
    expect(quiz.problem).toBe("failed");
    expect(quiz.questions).toEqual([]);
  });

  it("returns nothing for notes with nothing to quiz", async () => {
    const quiz = await buildNoteQuiz({ notes: [note({ body: "Words only." })], count: 10, writeQuestions: asks });
    expect(quiz.questions).toEqual([]);
  });
});

describe("topicAvailability", () => {
  it("says why a topic cannot be practiced", () => {
    const result = topicAvailability({ nouns: 0, nounsWithPlural: 0 }, []);
    expect(result.Articles).toEqual({ available: false, reason: "Needs at least 4 saved nouns. You have 0." });
    expect(result.Cases.available).toBe(false);
    expect(result.Cases.reason).toContain("cases");
  });

  it("counts example sentences and a conjugation table", () => {
    const result = topicAvailability({ nouns: 0, nounsWithPlural: 0 }, [accusative(), accusative(), conjugation()]);
    expect(result.Cases.available).toBe(true);
    expect(result.Verbs.available).toBe(true);
    expect(result["Word order"].available).toBe(false);
  });
});

describe("weakTopicInsight", () => {
  it("is kind and says what happened", () => {
    expect(weakTopicInsight({ topic: "Cases", source: "quiz", mistakes: 3, attempts: 5, chatDays: 0 })).toBe(
      "You missed 3 of 5 recent answers on cases. A short round could help.",
    );
    expect(weakTopicInsight({ topic: "Word order", source: "chat", mistakes: 0, attempts: 0, chatDays: 3 })).toBe(
      "You've asked about word order on 3 days lately. Want a short practice on that?",
    );
    expect(weakTopicInsight({ topic: "Verbs", source: "both", mistakes: 2, attempts: 4, chatDays: 3 })).toContain("and asked about it on 3 days");
  });

  it("never blames", () => {
    for (const source of ["quiz", "chat", "both"] as const) {
      const text = weakTopicInsight({ topic: "Verbs", source, mistakes: 2, attempts: 4, chatDays: 3 });
      expect(text).not.toMatch(/keep getting|wrong|fail|bad/i);
    }
  });
});

describe("topic names and note sources", () => {
  it("shows Greetings & wishes as Greetings & small talk and leaves other topics alone", async () => {
    const { topicName } = await import("@/lib/notes/config");
    expect(topicName("Greetings & wishes")).toBe("Greetings & small talk");
    expect(topicName("Cases")).toBe("Cases");
  });

  it("lists the notes a topic quiz draws on", () => {
    const result = topicAvailability({ nouns: 0, nounsWithPlural: 0 }, [accusative(), accusative(), conjugation()]);
    expect(result.Cases.noteTitles).toEqual(["The accusative", "The accusative"]);
  });
});
