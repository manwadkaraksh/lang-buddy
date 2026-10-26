const STEP_LABELS = ["Your name", "Daily goal", "First lesson"] as const;

export const ONBOARDING_STEPS = STEP_LABELS.length;

/** "Step 2 of 3 · Daily goal" and three bars. The words carry the meaning; the bars only echo them. */
export function StepProgress({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-3">
      <p aria-live="polite" className="whitespace-nowrap text-sm text-ink-2">
        Step {step} of {ONBOARDING_STEPS} · {STEP_LABELS[step - 1]}
      </p>
      <div aria-hidden className="flex w-36 gap-1.5">
        {STEP_LABELS.map((label, index) => (
          <span
            key={label}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${index < step ? "bg-brand" : "bg-secondary"}`}
          />
        ))}
      </div>
    </div>
  );
}
