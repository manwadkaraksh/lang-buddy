import { describe, expect, it } from "vitest";
import { scoreMessage } from "@/lib/content/score-tone";

describe("scoreMessage", () => {
  it("motivates a low score (0 to 3 of 8)", () => {
    for (const score of [0, 1, 2, 3]) expect(scoreMessage(score, 8).tone).toBe("low");
    expect(scoreMessage(0, 8).heading).toBe("Weiter so!");
  });

  it("encourages an average score (4 to 6 of 8)", () => {
    for (const score of [4, 5, 6]) expect(scoreMessage(score, 8).tone).toBe("average");
    expect(scoreMessage(5, 8).heading).toBe("Gut gemacht!");
  });

  it("praises a high score (7 and 8 of 8)", () => {
    for (const score of [7, 8]) expect(scoreMessage(score, 8).tone).toBe("high");
    expect(scoreMessage(8, 8).heading).toBe("Super gemacht!");
  });

  it("scales to other quiz lengths", () => {
    expect(scoreMessage(4, 10).tone).toBe("low");
    expect(scoreMessage(8, 10).tone).toBe("average");
    expect(scoreMessage(9, 10).tone).toBe("high");
  });

  it("praises when there is nothing to grade", () => {
    expect(scoreMessage(0, 0).tone).toBe("high");
  });

  it("gives each tone a different message", () => {
    const messages = [scoreMessage(0, 8), scoreMessage(5, 8), scoreMessage(8, 8)].map((m) => m.message);
    expect(new Set(messages).size).toBe(3);
  });
});
