import { CourseView } from "@/components/learn/course/CourseView";
import { PageContainer } from "@/components/PageContainer";
import { getCourse, getLesson } from "@/lib/content/load";
import { buildCourseView } from "@/lib/learn/course-view";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Learn" };

export default async function Page() {
  const progress = await getLessonProgress(await createClient());
  const course = buildCourseView(getCourse(), getLesson, progress);
  return (
    <PageContainer className="flex max-w-6xl flex-col max-lg:min-h-0 max-lg:overflow-hidden max-lg:pb-0">
      <CourseView course={course} />
    </PageContainer>
  );
}
