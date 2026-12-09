import { readFileSync } from "node:fs";
import { join } from "node:path";
import { notFound } from "next/navigation";
import { Lesson } from "@/lib/content/schema";
import { examTextsOf } from "@/lib/notes/exam-texts";
import { seedNoteSchema } from "@/lib/notes/note-schema";
import type { Note } from "@/lib/notes/types";
import { DevNotePreview } from "./DevNotePreview";

export const metadata = { title: "Dev: exam notes" };

const KEYS = ["a1-61", "a1-51", "a1-60", "a1-23"];

/** The lesson notes with exam texts, read straight from content/ as the seed script would store them. Not in production. */
export default async function Page({ searchParams }: { searchParams: Promise<{ key?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { key = KEYS[0] } = await searchParams;
  if (!KEYS.includes(key)) notFound();
  const read = (path: string[]) => JSON.parse(readFileSync(join(process.cwd(), ...path), "utf-8"));
  const seed = seedNoteSchema.parse(read(["content", "notes", `${key}.json`]));
  const lesson = Lesson.parse(read(["content", "a1", "lessons", `${key}.json`]));
  const note: Note = {
    id: `00000000-0000-4000-8000-${String(KEYS.indexOf(key) + 1).padStart(12, "0")}`,
    title: seed.title,
    rule: seed.rule,
    body: seed.body,
    examples: seed.examples,
    exceptions: seed.exceptions,
    topic: seed.topic,
    tags: seed.tags,
    written: examTextsOf(lesson),
    lessonKey: key,
    lessonNumber: lesson.number,
    moduleNumber: null,
    isSystem: true,
    origin: "lesson",
    addedAt: "2026-12-09T00:00:00Z",
    updatedAt: "2026-12-09T00:00:00Z",
  };
  return <DevNotePreview note={note} keys={KEYS} />;
}
