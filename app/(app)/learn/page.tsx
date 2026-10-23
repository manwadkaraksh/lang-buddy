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
    <PageContainer className="max-w-6xl">
      <CourseView course={course} />
    </PageContainer>
  );
}
