import { describe, expect, it } from "vitest";
import { hideGender } from "@/lib/quiz/hide-gender";

describe("hideGender", () => {
  it.each([
    ["teacher (f)", "teacher"],
    ["doctor (m)", "doctor"],
    ["child (n)", "child"],
    ["doctor (m/f)", "doctor"],
    ["student (f / m)", "student"],
    ["neighbour [f]", "neighbour"],
    ["teacher (fem.)", "teacher"],
    ["teacher (Masculine)", "teacher"],
    ["the sister (f), the nun (f)", "the sister, the nun"],
  ])("removes the marker from %s", (input, expected) => {
    expect(hideGender(input)).toBe(expected);
  });

  it("leaves ordinary meanings and other brackets alone", () => {
    expect(hideGender("bank (money)")).toBe("bank (money)");
    expect(hideGender("female teacher")).toBe("female teacher");
    expect(hideGender("to open (a door)")).toBe("to open (a door)");
    expect(hideGender("mother")).toBe("mother");
  });
});
