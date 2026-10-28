import { OverviewView } from "@/components/admin/OverviewView";
import { loadEarliestDay, loadOverviewData, todayUtc } from "@/lib/admin/data";
import { rangePresets, resolveRange } from "@/lib/admin/range";
import { requireAdmin } from "@/lib/admin/require-admin";

export default async function AdminOverviewPage({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  const today = todayUtc();
  const earliest = await loadEarliestDay();
  const range = resolveRange(params, today, earliest, "month");
  const data = await loadOverviewData(range, today);

  return <OverviewView data={data} range={range} today={today} earliest={earliest} presets={rangePresets(today, earliest)} />;
}
