import { describe, expect, it } from "vitest";
import { buildTutorSystemPrompt, buildWeakTopicsSection } from "@/lib/ai/prompts";
import type { NoteTopic } from "@/lib/notes/config";
import { rankWeakTopics, type ChatEventRow, type QuizAttemptRow } from "@/lib/progress/weak-topics";

const NOW = Date.parse("2026-10-20T12:00:00Z");
const DAY = 24 * 60 * 60 * 1000;
const ago = (days: number) => new Date(NOW - days * DAY).toISOString();

function answers(topic: NoteTopic, wrong: number, right: number, daysAgo = 1): QuizAttemptRow[] {
  return [
    ...Array.from({ length: wrong }, () => ({ topic, correct: false, answeredAt: ago(daysAgo) })),
    ...Array.from({ length: right }, () => ({ topic, correct: true, answeredAt: ago(daysAgo) })),
  ];
}

function asked(topic: NoteTopic, ...daysAgo: number[]): ChatEventRow[] {
  return daysAgo.map((days) => ({ topic, createdAt: ago(days) }));
}

const rank = (attempts: QuizAttemptRow[], chatEvents: ChatEventRow[] = []) =>
  rankWeakTopics({ attempts, chatEvents, now: NOW }).map((weak) => weak.topic);

describe("rankWeakTopics, quiz mistakes", () => {
  it("needs at least two wrong answers", () => {
    expect(rank(answers("Articles", 1, 0))).toEqual([]);
    expect(rank(answers("Articles", 2, 0))).toEqual(["Articles"]);
  });

  it("needs a quarter of the answers wrong, so a few slips among many right answers do not count", () => {
    expect(rank(answers("Articles", 2, 20))).toEqual([]);
    expect(rank(answers("Articles", 2, 6))).toEqual(["Articles"]);
  });

  it("ignores answers older than 30 days", () => {
    expect(rank(answers("Articles", 5, 0, 31))).toEqual([]);
  });

  it("ranks by mistakes, then error rate, then the latest mistake", () => {
    expect(rank([...answers("Verbs", 2, 0), ...answers("Articles", 4, 0)])).toEqual(["Articles", "Verbs"]);
    expect(rank([...answers("Verbs", 3, 3), ...answers("Articles", 3, 0)])).toEqual(["Articles", "Verbs"]);
    expect(rank([...answers("Verbs", 2, 0, 5), ...answers("Cases", 2, 0, 1)])).toEqual(["Cases", "Verbs"]);
  });

  it("breaks a full tie by the order of the topic list", () => {
    expect(rank([...answers("Verbs", 2, 0), ...answers("Articles", 2, 0)])).toEqual(["Articles", "Verbs"]);
  });

  it("returns at most three", () => {
    const attempts = (["Articles", "Cases", "Verbs", "Plurals"] as const).flatMap((topic) => answers(topic, 2, 0));
    expect(rank(attempts)).toHaveLength(3);
  });

  it("never ranks Other", () => {
    expect(rank(answers("Other", 5, 0))).toEqual([]);
  });
});

describe("rankWeakTopics, chat questions", () => {
  it("needs three separate days within 14 days", () => {
    expect(rank([], asked("Cases", 1, 2))).toEqual([]);
    expect(rank([], asked("Cases", 1, 2, 3))).toEqual(["Cases"]);
  });

  it("counts several questions on one day once", () => {
    const sameDay = [0.1, 0.2, 0.3, 0.4, 0.5].flatMap((hours) => asked("Cases", hours / 24));
    expect(rank([], sameDay)).toEqual([]);
  });

  it("ignores questions older than 14 days", () => {
    expect(rank([], asked("Cases", 15, 16, 17))).toEqual([]);
  });

  it("adds a point to a topic that is already weak from quizzes", () => {
    const attempts = [...answers("Verbs", 3, 0), ...answers("Articles", 3, 0)];
    expect(rank(attempts, asked("Verbs", 1, 2, 3))).toEqual(["Verbs", "Articles"]);
    expect(rank(attempts, asked("Articles", 1, 2, 3))).toEqual(["Articles", "Verbs"]);
  });

  it("never lifts a topic with no quiz mistakes above one with mistakes", () => {
    const weak = rankWeakTopics({
      attempts: answers("Verbs", 2, 0),
      chatEvents: asked("Cases", 1, 2, 3, 4, 5),
      now: NOW,
    });
    expect(weak.map((entry) => [entry.topic, entry.source])).toEqual([
      ["Verbs", "quiz"],
      ["Cases", "chat"],
    ]);
  });

  it("fills the list with chat-only topics only while fewer than three are weak from quizzes", () => {
    const attempts = ["Articles", "Verbs", "Plurals"].flatMap((topic) => answers(topic as NoteTopic, 2, 0));
    expect(rank(attempts, asked("Cases", 1, 2, 3))).toEqual(["Articles", "Verbs", "Plurals"]);
  });

  it("orders chat-only topics by days asked", () => {
    expect(rank([], [...asked("Cases", 1, 2, 3), ...asked("Verbs", 1, 2, 3, 4)])).toEqual(["Verbs", "Cases"]);
  });

  it("reports why a topic is weak", () => {
    const [weak] = rankWeakTopics({
      attempts: answers("Verbs", 2, 1),
      chatEvents: asked("Verbs", 1, 2, 3),
      now: NOW,
    });
    expect(weak).toEqual({ topic: "Verbs", source: "both", mistakes: 2, attempts: 3, chatDays: 3 });
  });

  it("returns nothing for a new learner", () => {
    expect(rank([])).toEqual([]);
  });
});

describe("the tutor's weak topics line", () => {
  it("lists the topics and keeps the answer to the question unchanged", () => {
    const prompt = buildTutorSystemPrompt("A1", [], ["Articles", "Word order"]);
    expect(prompt).toContain("Weak topics: Articles, Word order.");
    expect(prompt).toContain("Never change the answer to the learner's actual question");
    expect(prompt).toContain("never mention this list");
  });

  it("is left out when there is no quiz or chat data", () => {
    expect(buildWeakTopicsSection([])).toBe("");
    expect(buildTutorSystemPrompt("A1")).not.toContain("Weak topics");
  });
});
