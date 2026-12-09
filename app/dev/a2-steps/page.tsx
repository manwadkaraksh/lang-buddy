import { notFound } from "next/navigation";
import { LessonPlayer } from "@/components/learn/player/LessonPlayer";
import previewJson from "@/content/dev/a2-steps-preview.json";
import { getCast } from "@/lib/content/load";
import { Lesson } from "@/lib/content/schema";

export const metadata = { title: "Dev: A2 steps" };

/** The A2 skills steps (exercise and your turn) with real Module 1 content, to check them before lessons use them. Not in production. */
export default function Page() {
  if (process.env.NODE_ENV === "production") notFound();
  return <LessonPlayer lesson={Lesson.parse(previewJson)} cast={getCast("a2")} devTools />;
}
