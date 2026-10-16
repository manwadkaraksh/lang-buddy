"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { onboardingSchema } from "@/lib/profile/schema";

export type OnboardingState = { error?: string; saved?: boolean } | undefined;

// Saves the answers; the form moves on to the last step itself.
// A server action runs on the server but is called from a form: the browser
// never sees this code. We re-validate here because client checks can be bypassed.
export async function saveProfile(
  _prev: OnboardingState,
  formData: FormData,
): Promise<OnboardingState> {
  const parsed = onboardingSchema.safeParse({
    displayName: formData.get("displayName"),
    dailyGoalMinutes: formData.get("dailyGoalMinutes"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // RLS guarantees this can only touch the signed-in user's own row.
  const { error } = await supabase
    .from("profiles")
    .update({
      display_name: parsed.data.displayName,
      daily_goal_minutes: parsed.data.dailyGoalMinutes,
    })
    .eq("id", user.id);
  if (error) return { error: "Could not save your profile. Please try again." };

  return { saved: true };
}
