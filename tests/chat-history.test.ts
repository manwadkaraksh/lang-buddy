import { describe, expect, it } from "vitest";
import { selectHistory, type StoredMessage } from "@/lib/ai/history";
import { createOffTopicGate } from "@/lib/ai/off-topic-gate";
import { isOverHourlyLimit } from "@/lib/ai/rate-limit";
import { OFF_TOPIC_MARKER, buildTutorSystemPrompt } from "@/lib/ai/prompts";

const msg = (role: "user" | "assistant", content: string, is_off_topic = false): StoredMessage => ({
  role,
  content,
  is_off_topic,
});

describe("selectHistory", () => {
  it("keeps only the last 10 messages", () => {
    const rows = Array.from({ length: 14 }, (_, i) => msg(i % 2 === 0 ? "user" : "assistant", `m${i}`));
    const history = selectHistory(rows);
    expect(history).toHaveLength(10);
    expect(history[0].content).toBe("m4");
    expect(history[9].content).toBe("m13");
  });

  it("drops declined turns so they cost nothing later", () => {
    const history = selectHistory([
      msg("user", "hi"),
      msg("assistant", "Hallo!"),
      msg("user", "who won the match?", true),
      msg("assistant", "I can only help…", true),
      msg("user", "und du?"),
    ]);
    expect(history.map((h) => h.content)).toEqual(["hi", "Hallo!", "und du?"]);
  });

  it("never starts with an assistant message", () => {
    const rows = [msg("assistant", "a"), msg("user", "b"), msg("assistant", "c"), msg("user", "d")];
    expect(selectHistory(rows, 3).map((h) => h.content)).toEqual(["b", "c", "d"]);
    expect(selectHistory(rows, 2).map((h) => h.content)).toEqual(["d"]);
  });

  it("returns an empty list for no messages", () => {
    expect(selectHistory([])).toEqual([]);
  });
});

describe("createOffTopicGate", () => {
  it("passes normal text through", () => {
    const gate = createOffTopicGate();
    expect(gate.push("Die ")).toBe("Die ");
    expect(gate.push("Zeitung")).toBe("Zeitung");
    expect(gate.isOffTopic).toBe(false);
  });

  it("holds back a possible marker, then releases text that is not one", () => {
    const gate = createOffTopicGate();
    expect(gate.push("[OFF")).toBe("");
    expect(gate.push("ER] is a word")).toBe("[OFFER] is a word");
  });

  it("detects the marker even when split across chunks, and shows nothing", () => {
    const gate = createOffTopicGate();
    expect(gate.push(OFF_TOPIC_MARKER.slice(0, 5))).toBe("");
    expect(gate.push(OFF_TOPIC_MARKER.slice(5))).toBe("");
    expect(gate.push(" Sorry, that is not about German.")).toBe("");
    expect(gate.isOffTopic).toBe(true);
    expect(gate.flush()).toBe("");
  });

  it("flush releases a short held-back reply", () => {
    const gate = createOffTopicGate();
    expect(gate.push("[")).toBe("");
    expect(gate.flush()).toBe("[");
  });
});

describe("isOverHourlyLimit", () => {
  it("blocks at 30 messages in the last hour", () => {
    expect(isOverHourlyLimit(29)).toBe(false);
    expect(isOverHourlyLimit(30)).toBe(true);
  });
});

describe("buildTutorSystemPrompt", () => {
  const prompt = buildTutorSystemPrompt("A1");
  it("states the level, the article rule and the scope rule", () => {
    expect(prompt).toContain("A1");
    expect(prompt).toContain("der Tisch, die Tische");
    expect(prompt).toContain(OFF_TOPIC_MARKER);
  });
});
