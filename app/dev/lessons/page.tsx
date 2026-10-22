import Link from "next/link";
import { notFound } from "next/navigation";
import { PageContainer } from "@/components/PageContainer";
import { getAllLessonIds, getLesson } from "@/lib/content/load";

export const metadata = { title: "Dev: lessons" };

/** Every lesson in the course, for checking converted content. Not available in production. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  const lessons = getAllLessonIds().flatMap((id) => getLesson(id) ?? []);
  return (
    <PageContainer>
      <h1 className="text-title-lg">Lessons</h1>
      <ul className="mt-6 space-y-2">
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <Link href={`/dev/lessons/${lesson.id}`} className="inline-flex min-h-11 items-center text-brand-ink underline underline-offset-4">
              {lesson.number}. {lesson.title} ({lesson.steps.length} steps)
            </Link>
          </li>
        ))}
      </ul>
    </PageContainer>
  );
}
