import { DailyBars } from "@/components/admin/charts";
import { CARD, EYEBROW, HEADING } from "@/components/admin/styles";
import { busiestDaySentence, seriesStats, type SeriesPoint } from "@/lib/admin/series";

/** Learners active on each day of the period, with the average and the busiest day. */
export function DailyActiveCard({ points, today, caption }: { points: SeriesPoint[]; today: string; caption: string }) {
  const { average } = seriesStats(points, today);
  return (
    <section aria-labelledby="daily" className={`${CARD} space-y-5`}>
      <div className="space-y-1">
        <h2 id="daily" className={EYEBROW}>
          Daily active learners · {caption}
        </h2>
        <p className={HEADING}>{busiestDaySentence(points, today)}</p>
      </div>
      <DailyBars points={points} today={today} average={average} />
    </section>
  );
}
