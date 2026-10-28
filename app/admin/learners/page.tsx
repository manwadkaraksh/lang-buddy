import { LearnersView } from "@/components/admin/LearnersView";
import { loadLearners, totalLessons } from "@/lib/admin/data";
import { parseLearnerParams } from "@/lib/admin/lists";
import { requireAdmin } from "@/lib/admin/require-admin";
import { getAllLessonIds, getLesson } from "@/lib/content/load";

export default async function AdminLearnersPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireAdmin();
  const query = await searchParams;
  const rows = await loadLearners();
  const lessonNames = Object.fromEntries(
    getAllLessonIds().flatMap((id) => {
      const lesson = getLesson(id);
      return lesson ? [[id, `${lesson.number}. ${lesson.title}`]] : [];
    }),
  );

  return <LearnersView rows={rows} params={parseLearnerParams(query)} query={query} now={new Date()} totalLessons={totalLessons()} lessonNames={lessonNames} />;
}
