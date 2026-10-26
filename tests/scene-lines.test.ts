import { describe, expect, it } from "vitest";
import { AVATAR_WHO } from "@/components/learn/avatar/avatar-types";
import { pickSceneLine, SCENE_LINES } from "@/lib/auth/scene-lines";

describe("the sign-in welcome lines", () => {
  it("have a face, a name, a role and both languages", () => {
    for (const line of SCENE_LINES) {
      expect(AVATAR_WHO).toContain(line.who);
      for (const text of [line.speaker, line.role, line.german, line.english]) expect(text.trim().length).toBeGreaterThan(0);
    }
  });

  it("come from five different cast members", () => {
    expect(new Set(SCENE_LINES.map((line) => line.who)).size).toBe(SCENE_LINES.length);
    expect(SCENE_LINES).toHaveLength(5);
  });

  it("welcome the learner: nobody says goodbye on the way in", () => {
    for (const line of SCENE_LINES) {
      expect(`${line.german} ${line.english}`.toLowerCase()).not.toMatch(/tschüss|wiedersehen|\bbye\b|goodbye|abend noch|see you (tomorrow|later|soon)/);
    }
  });

  it("are short enough for a phone card (two lines at most)", () => {
    for (const line of SCENE_LINES) {
      expect(line.german.length).toBeLessThanOrEqual(50);
      expect(line.english.length).toBeLessThanOrEqual(50);
    }
  });

  it("pick a line by the random number, so every one can appear", () => {
    expect(pickSceneLine(() => 0)).toBe(SCENE_LINES[0]);
    expect(pickSceneLine(() => 0.999)).toBe(SCENE_LINES[SCENE_LINES.length - 1]);
  });
});
