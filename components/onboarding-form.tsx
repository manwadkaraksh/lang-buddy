"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import "@/components/learn/learn.css"; // the avatar colours
import { saveProfile } from "@/app/onboarding/actions";
import { DAILY_GOAL_OPTIONS, DEFAULT_DAILY_GOAL } from "@/lib/profile/schema";
import { cn } from "@/lib/utils";
import { WEEKLY_GOAL_DAYS } from "@/lib/progress/config";
import type { PaceInput } from "@/lib/onboarding/pace";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FormError } from "@/components/form-error";
import { LessonPanel } from "@/components/onboarding/LessonPanel";
import { MeetPanel } from "@/components/onboarding/MeetPanel";
import { ONBOARDING_STEPS, StepProgress } from "@/components/onboarding/StepProgress";
import { WeekPanel } from "@/components/onboarding/WeekPanel";

/** The lesson the last step offers (Lesson 0, a short warm-up). Null only if its file is missing, and then the button goes to the course map. */
export type FirstLesson = { id: string; number: string; title: string; minutes: number };

const GOAL_COPY: Record<number, { name: string; hint: string }> = {
  10: { name: "Light", hint: "A short lesson most days" },
  20: { name: "Steady", hint: "A lesson plus a quick review" },
  30: { name: "Serious", hint: "A lesson, a review and a chat" },
};

const CARD = "flex flex-col justify-center gap-6 rounded-lg border border-line bg-surface p-6 lg:p-12";
const HEADING = "text-title-lg outline-none";

export function OnboardingForm({ firstLesson, pace }: { firstLesson: FirstLesson | null; pace: PaceInput }) {
  const [stepState, setStep] = useState(1);
  const [name, setName] = useState("");
  const [goal, setGoal] = useState<number>(DEFAULT_DAILY_GOAL);
  const [nameError, setNameError] = useState("");
  const [state, action, pending] = useActionState(saveProfile, undefined);
  // The save result the learner stepped back from; saving again makes a new result, which moves them forward once more.
  const [backFrom, setBackFrom] = useState<typeof state>(undefined);

  // Once the server action has saved the profile we are on the hand-off step.
  const step = state?.saved && state !== backFrom ? ONBOARDING_STEPS : stepState;
  const first = name.trim();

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
    <div className="space-y-4">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-label uppercase text-ink-2">Getting started</p>
          <h1 className="text-title-lg">Welcome to Lang Buddy</h1>
        </div>
        <StepProgress step={step} />
      </header>

      <div className="grid grid-cols-1 gap-4 lg:min-h-[32rem] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* The panel comes second in the page but first on a phone, except on the goal step, where the choice must be what the
            learner sees first. It has nothing to tab to, so the order of focus is unaffected. */}
        <div className={cn("flex flex-col [&>*]:flex-1", step !== 2 && "max-lg:order-last")}>
          {step === 1 && (
            <form
              noValidate
              className={CARD}
              onSubmit={(e) => {
                e.preventDefault();
                if (!first) {
                  setNameError("Please tell us what to call you.");
                  return;
                }
                setNameError("");
                setStep(2);
              }}
            >
              <div className="space-y-2">
                <h2 id="step-heading" tabIndex={-1} lang="de" className={`font-german ${HEADING}`}>
                  Wie heißt du?
                </h2>
                <p className="text-ink-2">What&apos;s your name? Maya will use it when she greets you.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="displayName">Your first name or a nickname</Label>
                <Input
                  id="displayName"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (nameError) setNameError("");
                  }}
                  maxLength={40}
                  autoComplete="given-name"
                  aria-invalid={Boolean(nameError)}
                  aria-describedby="name-hint name-error"
                />
                <p id="name-hint" className="text-sm text-ink-2">
                  Only you see it.
                </p>
                <FormError id="name-error">{nameError}</FormError>
              </div>
              <Button type="submit" size="lg" className="w-full">
                Continue
              </Button>
            </form>
          )}

          {step === 2 && (
            <form action={action} className={CARD}>
              <input type="hidden" name="displayName" value={name} />
              <div className="space-y-2">
                <h2 id="step-heading" tabIndex={-1} className={HEADING}>
                  How much time a day, {first}?
                </h2>
                <p className="text-ink-2">Pick what fits a normal day. Short and regular beats long and rare.</p>
              </div>
              <fieldset className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <legend className="sr-only">Daily goal in minutes</legend>
                {DAILY_GOAL_OPTIONS.map((m) => (
                  <label
                    key={m}
                    className="group relative flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-input bg-surface p-4 pr-12 transition-colors duration-200 has-[:checked]:border-brand has-[:checked]:bg-brand-wash has-[:focus-visible]:ring-1 has-[:focus-visible]:ring-ring sm:flex-col sm:items-start sm:gap-2 sm:pr-4"
                  >
                    <input
                      type="radio"
                      name="dailyGoalMinutes"
                      value={m}
                      checked={goal === m}
                      onChange={() => setGoal(m)}
                      className="sr-only"
                    />
                    <span className="flex items-baseline gap-1 group-has-[:checked]:text-brand-ink">
                      <span className="text-title-lg">{m}</span>
                      <span className="text-sm">min</span>
                    </span>
                    <span className="min-w-[50%] flex-1 sm:min-w-0 sm:flex-none">
                      <span className="block font-bold">{GOAL_COPY[m]?.name}</span>
                      <span className="block text-sm text-ink-2">{GOAL_COPY[m]?.hint}</span>
                    </span>
                    {/* The check, not the colour alone, says which one is chosen. */}
                    {goal === m && (
                      <span className="absolute right-3 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full bg-brand text-brand-foreground sm:bottom-3 sm:top-auto sm:translate-y-0">
                        <Check size={14} aria-hidden />
                      </span>
                    )}
                  </label>
                ))}
              </fieldset>
              <p className="text-sm text-ink-2">Your weekly goal is {WEEKLY_GOAL_DAYS} days, so a missed day is fine.</p>
              <FormError>{state?.error}</FormError>
              <div className="flex flex-wrap gap-3">
                <Button type="button" variant="outline" size="lg" onClick={() => setStep(1)}>
                  <ArrowLeft aria-hidden /> Back
                </Button>
                <Button type="submit" size="lg" className="min-w-[55%] flex-1" disabled={pending}>
                  {pending ? "Saving…" : "Continue"}
                </Button>
              </div>
            </form>
          )}

          {step === ONBOARDING_STEPS && (
            <div className={CARD}>
              <div className="space-y-3">
                <h2 id="step-heading" tabIndex={-1} className={HEADING}>
                  You&apos;re all set, {first}.
                </h2>
                <p className="text-ink-2">You start at level A1. Your first lesson is a short warm-up, and you can skip it.</p>
                <ul className="flex flex-wrap gap-2 text-sm">
                  {[first, `${goal} min a day`, "A1 · Beginner"].map((chip) => (
                    <li key={chip} className="rounded-full bg-secondary px-3 py-1">
                      {chip}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-3 rounded-md border border-brand bg-brand-wash p-5">
                <p className="text-label uppercase text-brand-ink">Recommended for beginners</p>
                <div className="space-y-1">
                  <p className="text-title">{firstLesson ? `Lesson ${firstLesson.number} · ${firstLesson.title}` : "Start with the course map"}</p>
                  <p className="text-ink-2">
                    {firstLesson
                      ? `The sounds that surprise English speakers, with Jonas. About ${firstLesson.minutes} minutes, and it's optional.`
                      : "Pick a lesson from the course whenever you are ready."}
                  </p>
                </div>
                <Button asChild size="lg" className="w-full">
                  <Link href={firstLesson ? `/learn/${firstLesson.id}` : "/learn"}>
                    {firstLesson ? `Start Lesson ${firstLesson.number}` : "Open the course"} <ArrowRight aria-hidden />
                  </Link>
                </Button>
              </div>
              <div>
                <Button type="button" variant="outline" onClick={() => setBackFrom(state)}>
                  <ArrowLeft aria-hidden /> Back
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="lg:contents">
          {step === 1 && <MeetPanel name={name} />}
          {step === 2 && <WeekPanel goal={goal} pace={pace} />}
          {step === ONBOARDING_STEPS && <LessonPanel />}
        </div>
      </div>
    </div>
  );
}
