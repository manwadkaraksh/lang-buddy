import "@/components/learn/learn.css";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageContainer } from "@/components/PageContainer";
import { PropArt } from "@/components/learn/board/PropArt";
import { getAllLessonIds, getLesson } from "@/lib/content/load";
import { PROP_NAMES } from "@/lib/board/props";
import { BoardPreview } from "./BoardPreview";

export const metadata = { title: "Dev: boards" };

/** Every board in the course, in light and dark, and a gallery of all props. Not available in production. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  const boards = getAllLessonIds()
    .flatMap((id) => getLesson(id) ?? [])
    .flatMap((lesson) =>
      lesson.steps.flatMap((step) => (step.type === "walkthrough" && step.board ? [{ lesson, step, board: step.board }] : [])),
    );
  return (
    <PageContainer>
      <h1 className="text-title-lg">Boards</h1>
      <p className="mt-2 text-ink-2">{boards.length} boards in the course.</p>

      {boards.map(({ lesson, step, board }) => (
        <section key={step.id} className="mt-8 space-y-3" aria-label={`${lesson.title}: ${step.title}`}>
          <h2 className="text-title">
            Lesson {lesson.number}: {step.title}
          </h2>
          <Link href={`/dev/lessons/${lesson.id}`} className="inline-flex min-h-11 items-center text-brand-ink underline underline-offset-4">
            Open the lesson
          </Link>
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <BoardPreview board={board} label={`Board: ${step.title} (light)`} />
            <BoardPreview board={board} label={`Board: ${step.title} (dark)`} dark />
          </div>
        </section>
      ))}

      <h2 className="mt-12 text-title">Props</h2>
      <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
        {[false, true].map((dark) => (
          <ul key={String(dark)} className={`grid grid-cols-3 gap-4 rounded-lg bg-background p-4 text-foreground sm:grid-cols-4 ${dark ? "dark" : ""} lb-board-gallery`}>
            {PROP_NAMES.map((name) => (
              <li key={name} className="space-y-1 text-center">
                <PropArt name={name} className="lb-tone-ink mx-auto h-16 w-full" />
                <span className="text-sm text-ink-2">{name}</span>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </PageContainer>
  );
}
