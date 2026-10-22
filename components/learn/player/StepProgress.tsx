/** One segment per step. Finished steps are full, the current one fills as the learner moves through it. */
export function StepProgress({ total, current, fraction }: { total: number; current: number; fraction: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Lesson progress"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={Math.min(current, total)}
      className="flex gap-1.5"
    >
      {Array.from({ length: total }, (_, i) => {
        const fill = i < current ? 1 : i === current ? Math.max(fraction, 0.15) : 0;
        return (
          <span key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
            <span className="block h-full rounded-full bg-brand transition-[width] duration-300 ease-out" style={{ width: `${fill * 100}%` }} />
          </span>
        );
      })}
    </div>
  );
}
