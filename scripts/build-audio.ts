/**
 * Makes the audio for the whole course ahead of time, so lessons play instantly and cost nothing while learners use
 * them. It reads every lesson and curated note, works out who says each German text (lib/audio/voices.ts), and asks
 * Azure only for clips that are not stored yet, so it is safe to run again after editing a lesson or changing a voice.
 *
 * Run: npm run audio:build            (makes the missing clips)
 *      npm run audio:build -- --dry   (only counts what is missing and the characters Azure would bill)
 * Needs AZURE_SPEECH_KEY, AZURE_SPEECH_REGION, NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { synthesize } from "../lib/audio/azure";
import { speakerClipHash } from "../lib/audio/clip-key";
import { createAudioAdmin, supabaseClipStore } from "../lib/audio/clip-store";
import { collectCourseClips } from "../lib/audio/course-clips";
import { ensureClip } from "../lib/audio/clips";
import { Lesson } from "../lib/content/schema";
import { fetchAllRows } from "../lib/supabase/fetch-all";

const dry = process.argv.includes("--dry");
const CONCURRENCY = 3;

const need = ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SECRET_KEY", ...(dry ? [] : ["AZURE_SPEECH_KEY", "AZURE_SPEECH_REGION"])];
const missing = need.filter((name) => !process.env[name]);
if (missing.length > 0) {
  process.stderr.write(`Missing in .env.local: ${missing.join(", ")}\n`);
  process.exit(1);
}

const root = process.cwd();
// Every level's lessons (content/a1, content/a2, ...), found by folder name as in scripts/seed-notes.ts.
const levels = readdirSync(join(root, "content")).filter((name) => /^[a-z]\d$/.test(name));
const lessons = levels.flatMap((level) => {
  const lessonFolder = join(root, "content", level, "lessons");
  return readdirSync(lessonFolder)
    .filter((name) => name.endsWith(".json"))
    .map((name) => Lesson.parse(JSON.parse(readFileSync(join(lessonFolder, name), "utf-8"))));
});
const noteFolder = join(root, "content", "notes");
const noteExamples = readdirSync(noteFolder)
  .filter((name) => name.endsWith(".json"))
  .map((name) => (JSON.parse(readFileSync(join(noteFolder, name), "utf-8")).examples ?? []).map((e: { german: string }) => e.german));

const clips = collectCourseClips(lessons, noteExamples);
const admin = createAudioAdmin();
const store = supabaseClipStore(admin);

/** Azure's free tier allows only so many requests a minute; on "429 Too Many Requests" wait and try again. */
async function withRetry<T>(run: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await run();
    } catch (error) {
      const isBusy = error instanceof Error && error.message.includes("429");
      if (!isBusy || attempt >= 8) throw error;
      await new Promise((resolve) => setTimeout(resolve, 10_000 * attempt));
    }
  }
}

async function main() {
  // Ask the store which clips exist first, so the plan is known before any Azure call.
  const { data: stored, error } = await fetchAllRows<{ hash: string }>((from, to) =>
    admin.from("audio_clips").select("hash").order("hash").range(from, to),
  );
  if (error) throw new Error(error.message ?? "could not read audio_clips");
  const have = new Set(stored.map((row) => row.hash));
  const todo = clips.filter((clip) => !have.has(speakerClipHash(clip.speaker, clip.text)));
  const characters = todo.reduce((sum, clip) => sum + clip.text.length, 0);
  process.stdout.write(`${clips.length} clips in the course, ${clips.length - todo.length} stored, ${todo.length} to make (${characters} characters).\n`);
  if (dry || todo.length === 0) return;

  let done = 0;
  let failed = 0;
  const queue = [...todo];
  const worker = async () => {
    for (let clip = queue.shift(); clip; clip = queue.shift()) {
      try {
        await withRetry(() => ensureClip(clip.text, clip.speaker, store, synthesize));
        done += 1;
      } catch (error) {
        failed += 1;
        process.stderr.write(`Failed (${clip.speaker.who}, ${clip.text.length} characters): ${error instanceof Error ? error.message : String(error)}\n`);
      }
      if ((done + failed) % 50 === 0) process.stdout.write(`${done + failed} / ${todo.length}\n`);
    }
  };
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  process.stdout.write(`Made ${done}, failed ${failed}. Run it again to retry any that failed.\n`);
  if (failed > 0) process.exit(1);
}

main().catch((error) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
