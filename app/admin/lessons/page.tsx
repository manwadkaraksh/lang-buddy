import { LessonsView } from "@/components/admin/LessonsView";
import { loadEarliestDay, loadLessonRows, moduleOptions, todayUtc } from "@/lib/admin/data";
import { parseLessonParams } from "@/lib/admin/lists";
import { rangePresets, resolveRange } from "@/lib/admin/range";
import { requireAdmin } from "@/lib/admin/require-admin";

export default async function AdminLessonsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const query = await searchParams;
  const today = todayUtc();
  const earliest = await loadEarliestDay();
  const range = resolveRange(query, today, earliest, "all");
  const rows = await loadLessonRows(range.key === "all" ? null : range);

  return (
    <LessonsView
      rows={rows}
      params={parseLessonParams(query)}
      query={query}
      range={range}
      presets={rangePresets(today, earliest)}
      earliest={earliest}
      today={today}
      modules={moduleOptions()}
    />
  );
}
