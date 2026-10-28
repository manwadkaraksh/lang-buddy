import { SpendLine } from "@/components/admin/charts";
import { Meter } from "@/components/admin/Meter";
import { CARD, EYEBROW, HEADING, TD, TH } from "@/components/admin/styles";
import { formatDate, formatEur, formatNumber } from "@/lib/admin/format";
import type { SpendSummary } from "@/lib/admin/spend";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function paceSentence(spend: SpendSummary, monthName: string): string {
  const { projected } = spend.pace;
  if (spend.monthEur === 0) return "Nothing has been spent yet.";
  const ends = `At this pace ${monthName} ends at about ${formatEur(projected)}`;
  if (projected <= spend.budgetEur * 0.8) return `${ends}, well under budget.`;
  if (projected <= spend.budgetEur) return `${ends}, close to the budget.`;
  return `${ends}, over the budget. Claude would rest before the month ends.`;
}

/** Claude spend this month: the headline, the pace, a running line against an even pace, and a table by job with each job's share. */
export function SpendCard({ spend, today }: { spend: SpendSummary; today: string }) {
  const monthName = MONTHS[Number(today.slice(5, 7)) - 1];
  const daysInMonth = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)), 0)).getUTCDate();
  const monthStart = `${today.slice(0, 7)}-01`;
  const monthEnd = `${today.slice(0, 7)}-${String(daysInMonth).padStart(2, "0")}`;

  return (
    <section aria-labelledby="spend" className={`${CARD} space-y-5`}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
        <div className="space-y-3">
          <h2 id="spend" className={EYEBROW}>
            Claude spend · {monthName} budget
          </h2>
          <p className={HEADING}>
            {formatEur(spend.monthEur)} of {formatEur(spend.budgetEur)} used this month ({spend.monthPercent}%).
          </p>
          <p className="text-[var(--a-ink-2)]">
            Today {formatEur(spend.dayEur)} of a {formatEur(spend.dailyCapEur)} daily cap. {paceSentence(spend, monthName)}
          </p>
          <div role="meter" aria-label="Share of the monthly Claude budget used" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(spend.monthPercent, 100)}>
            <Meter percent={spend.monthPercent} tone="teal" className="h-2.5" />
          </div>
          {spend.recordedSince && (
            <p className="rounded-xl bg-[var(--a-teal-wash)] p-3 text-sm text-[var(--a-ink)]">
              Counted from {formatDate(spend.recordedSince)}, when the app began recording Claude calls. Earlier use this month is not included, so the
              Anthropic console can show more.
            </p>
          )}
        </div>
        <SpendLine running={spend.runningByDay} budgetEur={spend.budgetEur} daysInMonth={daysInMonth} monthStart={monthStart} monthEnd={monthEnd} />
      </div>

      {spend.byJob.length === 0 ? (
        <p className="text-[var(--a-ink-2)]">No Claude calls this month yet.</p>
      ) : (
        // A table that scrolls sideways must be reachable by keyboard (WCAG 2.1.1), which is why this region takes focus.
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        <div role="region" aria-label="Claude spend by job" tabIndex={0} className="overflow-x-auto rounded-2xl border border-[var(--a-line)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
          <table className="w-full min-w-[40rem] text-sm">
            <caption className="sr-only">Claude spend this month by job</caption>
            <thead className="bg-[var(--a-subtle)]">
              <tr>
                <th scope="col" className={TH}>Job</th>
                <th scope="col" className={`${TH} text-right`}>Calls</th>
                <th scope="col" className={`${TH} text-right`}>Tokens in / out</th>
                <th scope="col" className={`${TH} text-right`}>Cost</th>
                <th scope="col" className={`${TH} w-56`}>% of total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--a-line)]">
              {spend.byJob.map((row) => (
                <tr key={row.job}>
                  <th scope="row" className={`${TD} text-left font-semibold`}>{row.job}</th>
                  <td className={`${TD} text-right tabular-nums`}>{formatNumber(row.calls)}</td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {formatNumber(row.inputTokens)} / {formatNumber(row.outputTokens)}
                  </td>
                  <td className={`${TD} text-right font-semibold tabular-nums`}>{formatEur(row.eur)}</td>
                  <td className={TD}>
                    <div className="flex items-center gap-3">
                      <Meter percent={row.sharePercent} tone="teal" className="flex-1" />
                      <span className="w-14 text-right tabular-nums">{row.sharePercent.toFixed(1)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[var(--a-subtle)] font-bold">
              <tr>
                <th scope="row" className={`${TD} text-left`}>Total</th>
                <td className={`${TD} text-right tabular-nums`}>{formatNumber(spend.totals.calls)}</td>
                <td className={`${TD} text-right tabular-nums`}>
                  {formatNumber(spend.totals.inputTokens)} / {formatNumber(spend.totals.outputTokens)}
                </td>
                <td className={`${TD} text-right tabular-nums`}>{formatEur(spend.totals.eur)}</td>
                <td className={`${TD} text-right tabular-nums`}>100%</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
    </section>
  );
}
