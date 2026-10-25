"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { saveProfile } from "@/app/onboarding/actions";
import { DAILY_GOAL_OPTIONS, DEFAULT_DAILY_GOAL } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/form-error";

const STEPS = 3;

/** The lesson the last step offers (Lesson 0, a short warm-up). Null only if its file is missing, and then the button goes to the course map. */
export type FirstLesson = { id: string; number: string; title: string; minutes: number };

export function OnboardingForm({ firstLesson }: { firstLesson: FirstLesson | null }) {
  const [stepState, setStep] = useState(1);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<number>(DEFAULT_DAILY_GOAL);
  const [nameError, setNameError] = useState("");
  const [state, action, pending] = useActionState(saveProfile, undefined);

  // Once the server action has saved the profile we are on the hand-off step.
  const step = state?.saved ? STEPS : stepState;

  // Each step replaces the last one, which would drop keyboard focus onto <body>.
  // Move it to the new step's heading instead (skipped on first render).
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    document.getElementById("step-heading")?.focus();
  }, [step]);

  return (
    <div className="space-y-6">
      <div className="flex min-h-11 items-center justify-between">
        {step > 1 && step < STEPS ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setStep(step - 1)}>
            <ArrowLeft aria-hidden /> Back
          </Button>
        ) : (
          <span />
        )}
        <p className="text-sm text-ink-2" aria-live="polite">
          Step {step} of {STEPS}
        </p>
      </div>

      {step === 1 && (
        <form
          noValidate
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) {
              setNameError("Please tell us what to call you.");
              return;
            }
            setNameError("");
            setStep(2);
          }}
        >
          <h1 id="step-heading" tabIndex={-1} lang="de" className="font-german text-title-lg outline-none">
            Wie heißt du?
          </h1>
          <div className="space-y-2">
            <Label htmlFor="displayName">What should we call you?</Label>
            <Input
              id="displayName"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              autoComplete="given-name"
              aria-invalid={Boolean(nameError)}
              aria-describedby="name-error"
            />
            <FormError id="name-error">{nameError}</FormError>
          </div>
          <Button type="submit" size="lg" className="w-full">
            Continue
          </Button>
        </form>
      )}

      {step === 2 && (
        <form action={action} className="space-y-6">
          <input type="hidden" name="displayName" value={name} />
          <div className="space-y-1">
            <h1 id="step-heading" tabIndex={-1} lang="de" className="font-german text-title-lg outline-none">
              Wie viel Zeit hast du?
            </h1>
            <p className="text-ink-2">Pick a daily goal. You can change it later.</p>
          </div>
          <fieldset className="grid grid-cols-3 gap-3">
            <legend className="sr-only">Daily goal in minutes</legend>
            {DAILY_GOAL_OPTIONS.map((m) => (
              <label
                key={m}
                className={cn(
                  "relative flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-input bg-surface transition-colors duration-200",
                  // Selected = thicker ink border, wash fill and a check icon, so it isn't colour alone.
                  "has-[:checked]:border-ink has-[:checked]:bg-brand-wash",
                  "has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-ring",
                )}
              >
                <input
                  type="radio"
                  name="dailyGoalMinutes"
                  value={m}
                  checked={goal === m}
                  onChange={() => setGoal(m)}
                  className="sr-only"
                />
                {goal === m && <Check size={18} aria-hidden className="absolute right-2 top-2" />}
                <span className="font-german text-title-lg">{m}</span>
                <span className="text-sm text-ink-2">minutes</span>
              </label>
            ))}
          </fieldset>
          <FormError>{state?.error}</FormError>
          <Button type="submit" size="lg" className="w-full" disabled={pending}>
            {pending ? "Saving…" : "Continue"}
          </Button>
        </form>
      )}

      {step === 3 && (
        <div className="space-y-6">
          <div className="space-y-1">
            <h1 id="step-heading" tabIndex={-1} className="font-german text-title-lg outline-none">
              <span lang="de">Hallo</span>, {name.trim()}!
            </h1>
            <p className="text-ink-2">
              You start at level A1. Your first lesson is a short warm-up, and you can skip it.
            </p>
          </div>
          <div className="rounded-lg border bg-surface p-4">
            <p className="text-label uppercase text-ink-2">
              {firstLesson ? `Lesson ${firstLesson.number} · About ${firstLesson.minutes} minutes` : "Your course"}
            </p>
            <p className="font-german text-xl">{firstLesson ? firstLesson.title : "Start with the course map"}</p>
          </div>
          <Button asChild size="lg" className="w-full">
            <Link href={firstLesson ? `/learn/${firstLesson.id}` : "/learn"}>{firstLesson ? `Start Lesson ${firstLesson.number}` : "Open the course"}</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
