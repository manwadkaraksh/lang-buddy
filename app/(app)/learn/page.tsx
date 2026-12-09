import { CourseView } from "@/components/learn/course/CourseView";
import { PageContainer } from "@/components/PageContainer";
import { getCast, getCourse, getLesson } from "@/lib/content/load";
import { buildCourseView } from "@/lib/learn/course-view";
import { levelOptions, resolveLevel } from "@/lib/learn/learner-level";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { requireProfile } from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Learn" };

export default async function Page() {
  const { profile } = await requireProfile();
  const progress = await getLessonProgress(await createClient());
  const levelId = resolveLevel(profile?.level);
  const course = buildCourseView(getCourse(levelId), getLesson, progress, getCast(levelId).lead);
  const levels = levelOptions(progress);
  const level = levels.find((option) => option.id === levelId) ?? levels[0];
  return (
    <PageContainer className="flex max-w-6xl flex-col max-lg:min-h-0 max-lg:overflow-hidden max-lg:pb-0">
      {/* Keyed by level, so switching level starts the map at that course's next lesson instead of keeping the old choice. */}
      <CourseView key={levelId} course={course} level={level} levels={levels} />
    </PageContainer>
  );
}
