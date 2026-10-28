import { LearnersView } from "@/components/admin/LearnersView";
import { FIXTURE_LESSON_NAMES, FIXTURE_NOW, fixtureLearners } from "@/lib/admin/fixtures";
import { parseLearnerParams } from "@/lib/admin/lists";

export default async function DevAdminLearners({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const query = await searchParams;
  return (
    <LearnersView
      rows={fixtureLearners()}
      params={parseLearnerParams(query)}
      query={query}
      now={FIXTURE_NOW}
      totalLessons={71}
      lessonNames={FIXTURE_LESSON_NAMES}
      basePath="/dev/admin/learners"
      detailPath="/dev/admin/learners"
    />
  );
}
