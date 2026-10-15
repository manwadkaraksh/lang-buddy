"use client";

import { useActionState } from "react";
import { saveProfile } from "@/app/onboarding/actions";
import { DAILY_GOAL_OPTIONS } from "@/lib/profile/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function OnboardingForm() {
  const [state, action, pending] = useActionState(saveProfile, undefined);

  return (
    <form action={action} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="displayName">What should we call you?</Label>
        <Input id="displayName" name="displayName" required maxLength={40} autoComplete="given-name" />
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Daily goal</legend>
        <div className="grid grid-cols-2 gap-2">
          {DAILY_GOAL_OPTIONS.map((m) => (
            <label
              key={m}
              className="flex min-h-12 cursor-pointer items-center justify-center rounded-md border text-sm has-[:checked]:border-primary has-[:checked]:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
            >
              <input type="radio" name="dailyGoalMinutes" value={m} defaultChecked={m === 15} className="sr-only" />
              {m} min / day
            </label>
          ))}
        </div>
      </fieldset>

      <p className="text-sm text-muted-foreground">Level: A1 (the only level in this version).</p>

      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Start learning"}
      </Button>
    </form>
  );
}
