import { Meter } from "@/components/admin/Meter";
import { CARD, EYEBROW, HEADING } from "@/components/admin/styles";
import type { FunnelStage } from "@/lib/admin/funnel";

/** How far learners get: signed up, finished setup, opened a lesson, finished a lesson, finished Module 1. */
export function FunnelCard({ stages, sentence }: { stages: FunnelStage[]; sentence: string }) {
  return (
    <section aria-labelledby="funnel" className={`${CARD} space-y-5`}>
      <div className="space-y-1">
        <h2 id="funnel" className={EYEBROW}>
          Learner journey · all time
        </h2>
        <p className={HEADING}>{sentence}</p>
      </div>
      <ol className="space-y-4">
        {stages.map((stage) => (
          <li key={stage.key} className="space-y-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="font-semibold">{stage.label}</span>
              <span>
                <strong>{stage.count}</strong> <span className="text-[var(--a-ink-2)]">· {stage.percent}%</span>
              </span>
            </div>
            <Meter percent={stage.percent} tone="teal" />
            {stage.fewerThanBefore !== null && (
              <p className="text-xs text-[var(--a-ink-2)]">
                {stage.fewerThanBefore} fewer than the step before{stage.isBiggestDrop ? " · the biggest drop" : ""}
              </p>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
