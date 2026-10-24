import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { seedNoteSchema } from "@/lib/notes/note-schema";

/** The few lines of a lesson's curated note that the Done screen shows; the whole note is in Collection → Notes. */
export type LessonNote = { title: string; rule: string };

/** Reads content/notes/<lessonId>.json at build time. Returns null when the lesson has no note file (or it is invalid). */
export function getLessonNote(lessonId: string): LessonNote | null {
  const file = join(process.cwd(), "content", "notes", `${lessonId}.json`);
  if (!existsSync(file)) return null;
  const parsed = seedNoteSchema.safeParse(JSON.parse(readFileSync(file, "utf-8")));
  return parsed.success ? { title: parsed.data.title, rule: parsed.data.rule } : null;
}
