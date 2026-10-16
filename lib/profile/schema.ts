import { z } from "zod";

export const DAILY_GOAL_OPTIONS = [10, 20, 30] as const;

export const DEFAULT_DAILY_GOAL = 10;

export const onboardingSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Please enter a name")
    .max(40, "Keep it under 40 characters"),
  dailyGoalMinutes: z.coerce
    .number()
    .int()
    .refine((n) => (DAILY_GOAL_OPTIONS as readonly number[]).includes(n), {
      message: "Pick one of the goals",
    }),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
