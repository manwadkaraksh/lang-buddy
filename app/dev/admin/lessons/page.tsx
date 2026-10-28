import { LessonsView } from "@/components/admin/LessonsView";
import { FIXTURE_EARLIEST, FIXTURE_MODULES, FIXTURE_TODAY, fixtureLessons } from "@/lib/admin/fixtures";
import { parseLessonParams } from "@/lib/admin/lists";
import { rangePresets, resolveRange } from "@/lib/admin/range";

export default async function DevAdminLessons({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  return (
    <LessonsView
      rows={fixtureLessons()}
      params={parseLessonParams(query)}
      query={query}
      range={resolveRange(query, FIXTURE_TODAY, FIXTURE_EARLIEST, "all")}
      presets={rangePresets(FIXTURE_TODAY, FIXTURE_EARLIEST)}
      earliest={FIXTURE_EARLIEST}
      today={FIXTURE_TODAY}
      modules={FIXTURE_MODULES}
      basePath="/dev/admin/lessons"
    />
  );
}
