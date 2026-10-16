import { describe, expect, it } from "vitest";
import { onboardingSchema } from "@/lib/profile/schema";

describe("onboardingSchema", () => {
  it("accepts a name and an allowed goal, coercing the form string", () => {
    const r = onboardingSchema.parse({ displayName: "  Akshata ", dailyGoalMinutes: "20" });
    expect(r).toEqual({ displayName: "Akshata", dailyGoalMinutes: 20 });
  });

  it("rejects an empty name", () => {
    expect(onboardingSchema.safeParse({ displayName: "   ", dailyGoalMinutes: "10" }).success).toBe(false);
  });

  it("rejects a goal that is not offered", () => {
    expect(onboardingSchema.safeParse({ displayName: "A", dailyGoalMinutes: "15" }).success).toBe(false);
  });

  it("rejects a missing goal", () => {
    expect(onboardingSchema.safeParse({ displayName: "A", dailyGoalMinutes: null }).success).toBe(false);
  });
});
