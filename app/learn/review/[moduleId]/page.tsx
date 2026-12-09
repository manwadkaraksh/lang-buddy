import { notFound, redirect } from "next/navigation";
import { ModuleReview } from "@/components/learn/review/ModuleReview";
import { getCourseOf, getLesson } from "@/lib/content/load";
import { buildReview, canReviewModule, reviewDay } from "@/lib/learn/review";
import { getLessonProgress } from "@/lib/learn/progress-rows";
import { createClient } from "@/lib/supabase/server";
import type { Lesson } from "@/lib/content/schema";

export const metadata = { title: "Module review" };

export default async function ReviewPage({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params;
  const course = getCourseOf(moduleId);
  const index = course ? course.modules.findIndex((m) => m.id === moduleId) : -1;
  if (!course || index < 0) notFound();
  const courseModule = course.modules[index];

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const progress = await getLessonProgress(supabase);
  const done = new Set(progress.filter((row) => row.status === "completed").map((row) => row.lessonId));
  const lessons = courseModule.lessonIds.filter((id) => done.has(id)).flatMap((id) => getLesson(id) ?? []) as Lesson[];
  // Too early: nothing to review yet, so go back to the course instead of showing an empty quiz.
  if (!canReviewModule(lessons.length)) redirect("/learn");

  const items = buildReview(lessons, `${user.id}:${courseModule.id}:${reviewDay()}`);
  return <ModuleReview moduleId={courseModule.id} moduleNumber={index + 1} moduleTitle={courseModule.shortTitle} items={items} />;
}
