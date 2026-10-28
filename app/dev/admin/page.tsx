import { OverviewView } from "@/components/admin/OverviewView";
import { FIXTURE_EARLIEST, FIXTURE_TODAY, fixtureOverview } from "@/lib/admin/fixtures";
import { rangePresets, resolveRange } from "@/lib/admin/range";

export default async function DevAdminOverview({ searchParams }: { searchParams: Promise<{ range?: string; from?: string; to?: string }> }) {
  const range = resolveRange(await searchParams, FIXTURE_TODAY, FIXTURE_EARLIEST, "month");
  return (
    <OverviewView
      data={fixtureOverview(range.from, range.to)}
      range={range}
      today={FIXTURE_TODAY}
      earliest={FIXTURE_EARLIEST}
      presets={rangePresets(FIXTURE_TODAY, FIXTURE_EARLIEST)}
      basePath="/dev/admin"
      lessonsHref="/dev/admin/lessons"
    />
  );
}
