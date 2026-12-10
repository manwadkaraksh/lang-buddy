/**
 * Seeds the curated notes: reads every file in content/notes/ and upserts it as a system note (no owner), matched by
 * its `key`. Each file belongs to a lesson; the lesson's number and its module's number come from the course files,
 * so they can never disagree with the course. The lesson's exam-style texts (email, letter, text messages, form) are
 * copied from the lesson file in the same way. Safe to run again: it updates notes in place, and it removes curated
 * notes whose file no longer exists (it prints their titles first).
 *
 * Run: npm run seed:notes   (needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { Course } from "../lib/content/course-schema";
import { Lesson } from "../lib/content/schema";
import { examTextsOf } from "../lib/notes/exam-texts";
import { seedNoteSchema } from "../lib/notes/note-schema";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  process.stderr.write("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.\n");
  process.exit(1);
}

const folder = join(process.cwd(), "content", "notes");
const files = readdirSync(folder).filter((name) => name.endsWith(".json"));

// Each lesson's module number comes from its own level's course ("a2-03" is in A2's Module 1).
const levels = readdirSync(join(process.cwd(), "content")).filter((name) => /^[a-z]\d$/.test(name));
const moduleOf = new Map(
  levels.flatMap((level) => {
    const course = Course.parse(JSON.parse(readFileSync(join(process.cwd(), "content", level, "course.json"), "utf-8")));
    return course.modules.flatMap((module, index) => module.lessonIds.map((id) => [id, index + 1] as const));
  }),
);
const readLesson = (id: string) => Lesson.parse(JSON.parse(readFileSync(join(process.cwd(), "content", id.slice(0, 2), "lessons", `${id}.json`), "utf-8")));

const rows = files.map((name) => {
  const parsed = seedNoteSchema.safeParse(JSON.parse(readFileSync(join(folder, name), "utf-8")));
  if (!parsed.success) {
    process.stderr.write(`${name} is not a valid note:\n${parsed.error.message}\n`);
    process.exit(1);
  }
  const { key, lessonId, ...content } = parsed.data;
  const moduleNumber = lessonId ? moduleOf.get(lessonId) : null;
  const lesson = lessonId ? readLesson(lessonId) : null;
  if (lessonId && !moduleNumber) {
    process.stderr.write(`${name}: lesson ${lessonId} is not in course.json.\n`);
    process.exit(1);
  }
  return {
    ...content,
    seed_key: key,
    owner_id: null,
    source: "system",
    level: (lessonId ?? "a1").slice(0, 2).toUpperCase(), // "A2" for an A2 lesson note; general notes count as A1
    lesson_key: lessonId ?? null,
    lesson_number: lesson ? lesson.number : null,
    // The lesson's email, letter, text messages or form, copied so the note shows them exactly as the lesson does.
    written: lesson ? examTextsOf(lesson) : [],
    module_number: moduleNumber ?? null,
    updated_at: new Date().toISOString(),
  };
});

const keys = rows.map((row) => row.seed_key);
if (new Set(keys).size !== keys.length) {
  process.stderr.write("Two note files share the same key.\n");
  process.exit(1);
}

async function main() {
  const supabase = createClient(url!, secret!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await supabase.from("notes").upsert(rows, { onConflict: "seed_key" });
  if (error) {
    process.stderr.write(`Seeding failed: ${error.message}\n`);
    process.exit(1);
  }
  process.stdout.write(`Seeded ${rows.length} curated notes.\n`);

  // Curated notes with no file any more (a retired or renamed note) are removed.
  const { data: existing, error: listError } = await supabase.from("notes").select("id, title, seed_key").is("owner_id", null);
  if (listError) {
    process.stderr.write(`Could not list curated notes: ${listError.message}\n`);
    process.exit(1);
  }
  const stale = (existing ?? []).filter((note) => !keys.includes(note.seed_key as string));
  if (stale.length > 0) {
    process.stdout.write(`Removing ${stale.length} curated notes that have no file: ${stale.map((note) => note.title).join("; ")}\n`);
    const { error: deleteError } = await supabase.from("notes").delete().in("id", stale.map((note) => note.id));
    if (deleteError) {
      process.stderr.write(`Removing failed: ${deleteError.message}\n`);
      process.exit(1);
    }
  }
}

void main();
