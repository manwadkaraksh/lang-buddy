/**
 * Seeds the Grammar Guide: reads every file in content/notes/ and upserts it as a system note
 * (no owner), matched by its `key`. Safe to run again: it updates notes in place.
 *
 * Run: npm run seed:notes   (needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local)
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { seedNoteSchema } from "../lib/notes/note-schema";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  process.stderr.write("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.\n");
  process.exit(1);
}

const folder = join(process.cwd(), "content", "notes");
const files = readdirSync(folder).filter((name) => name.endsWith(".json"));

const rows = files.map((name) => {
  const parsed = seedNoteSchema.safeParse(JSON.parse(readFileSync(join(folder, name), "utf-8")));
  if (!parsed.success) {
    process.stderr.write(`${name} is not a valid note:\n${parsed.error.message}\n`);
    process.exit(1);
  }
  const { key, ...content } = parsed.data;
  return { ...content, seed_key: key, owner_id: null, source: "system", level: "A1", updated_at: new Date().toISOString() };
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
  process.stdout.write(`Seeded ${rows.length} Grammar Guide notes.\n`);
}

void main();
