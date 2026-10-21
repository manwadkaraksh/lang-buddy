import { describe, expect, it } from "vitest";
import { describeAccuracy } from "@/lib/progress/accuracy";
import { nextStep } from "@/lib/quiz/next-step";
import { groupMissed, practisableTopic, quizTopicLabel } from "@/lib/quiz/summary";
import type { PractiseTopic, TopicAvailability } from "@/lib/quiz/targets";
import type { QuizQuestion } from "@/lib/quiz/types";

function wordQuestion(wordId: string, topic: QuizQuestion["topic"]): QuizQuestion {
  return {
    id: `q-${wordId}`,
    topic,
    explanation: "",
    kind: "meaning",
    wordId,
    lemma: wordId,
    article: null,
    english: "x",
    options: ["x", "y"],
    answer: "x",
  };
}

function noteQuestion(noteId: string, sentence: string): QuizQuestion {
  return {
    id: `n-${noteId}`,
    topic: "Verbs",
    explanation: "",
    kind: "note_blank",
    noteId,
    noteTitle: "Verbs that change",
    sentence,
    hint: "",
    options: ["a", "b"],
    answer: "a",
  };
}

describe("nextStep", () => {
  it("asks for words below the quiz minimum", () => {
    expect(nextStep(0, 0)).toEqual({ kind: "save-words", wordCount: 0 });
    expect(nextStep(3, 3)).toEqual({ kind: "save-words", wordCount: 3 });
  });

  it("reviews due words, and the quiz size is capped", () => {
    expect(nextStep(66, 66)).toEqual({ kind: "review", dueCount: 66, quizLength: 10 });
    expect(nextStep(5, 2)).toEqual({ kind: "review", dueCount: 2, quizLength: 5 });
  });

  it("offers practice when nothing is due", () => {
    expect(nextStep(8, 0)).toEqual({ kind: "practise", quizLength: 8 });
  });
});

describe("groupMissed", () => {
  it("groups wrong answers by topic in the order they were missed and skips right ones", () => {
    const groups = groupMissed([
      { question: wordQuestion("wann", "Other"), correct: false },
      { question: noteQuestion("n1", "Er ___ mit dem Bus."), correct: false },
      { question: wordQuestion("Buch", "Plurals"), correct: true },
      { question: wordQuestion("Haus", "Other"), correct: false },
    ]);
    expect(groups.map((group) => [group.topic, group.questions.length])).toEqual([
      ["Other", 2],
      ["Verbs", 1],
    ]);
  });

  it("lists a word or sentence asked twice once", () => {
    const question = wordQuestion("wann", "Other");
    expect(groupMissed([{ question, correct: false }, { question, correct: false }])[0].questions).toHaveLength(1);
  });

  it("is empty for a perfect round", () => {
    expect(groupMissed([{ question: wordQuestion("wann", "Other"), correct: true }])).toEqual([]);
  });
});

describe("practisableTopic", () => {
  const availability = Object.fromEntries(
    (["Articles", "Plurals", "Verbs", "Cases", "Word order"] as const).map((topic) => [
      topic,
      { available: topic !== "Cases", reason: null },
    ]),
  ) as Record<PractiseTopic, TopicAvailability>;

  it("returns the topic only when it can be practised now", () => {
    expect(practisableTopic("Verbs", availability)).toBe("Verbs");
    expect(practisableTopic("Cases", availability)).toBeNull();
    expect(practisableTopic("Other", availability)).toBeNull();
  });
});

describe("describeAccuracy", () => {
  it("shows counts only until there are five answers", () => {
    expect(describeAccuracy(3, 4)).toEqual({ percent: null, text: "3 of 4 answers right", isEarly: true });
    expect(describeAccuracy(1, 1).text).toBe("1 of 1 answer right");
  });

  it("shows a percentage from five answers", () => {
    expect(describeAccuracy(4, 5)).toEqual({ percent: 80, text: "80% · 4 of 5", isEarly: false });
  });
});

describe("quizTopicLabel", () => {
  it("calls the topic of meaning questions Vocabulary and leaves the others alone", () => {
    expect(quizTopicLabel("Other")).toBe("Vocabulary");
    expect(quizTopicLabel("Verbs")).toBe("Verbs");
  });
});
