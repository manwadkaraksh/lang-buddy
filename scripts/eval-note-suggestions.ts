/**
 * Measures how reliably the tutor suggests notes (PRD 6.1). Each case in evals/note-suggestions/cases.json
 * is a learner message and the outcomes that count as right:
 *   "existing:<note key>"  the tutor points to that Grammar Guide note
 *   "draft"                the tutor drafts a new note
 *   "none"                 the tutor suggests nothing
 * The Grammar Guide search and the tutor call are the real ones, so a run costs real money
 * (one tutor call per case per run) and the answers vary a little between runs.
 *
 * Run: npm run eval:notes            (needs the Supabase and Anthropic keys in .env.local and the seeded notes)
 *      npm run eval:notes -- --runs 3
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { streamTutorReply } from "../lib/ai/tutor";
import { buildTsQuery } from "../lib/notes/search";
import { MAX_NOTE_MATCHES, parseSuggestion, type NoteMatch } from "../lib/notes/suggestion";

const CONCURRENCY = 4;

const casesSchema = z.array(z.object({ message: z.string().min(1), expect: z.array(z.string()).min(1) }));
const cases = casesSchema.parse(JSON.parse(readFileSync(join(process.cwd(), "evals", "note-suggestions", "cases.json"), "utf-8")));

const runsFlag = process.argv.indexOf("--runs");
const runs = runsFlag >= 0 ? Math.max(1, Number(process.argv[runsFlag + 1]) || 1) : 1;

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) {
  process.stderr.write("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY.\n");
  process.exit(1);
}

type NoteRow = { id: string; seed_key: string | null; title: string; rule: string };

async function main() {
  const supabase = createClient(url!, secret!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: all, error } = await supabase.from("notes").select("id, seed_key, title, rule").is("owner_id", null);
  if (error || !all || all.length === 0) {
    process.stderr.write("No Grammar Guide notes found. Run npm run seed:notes first.\n");
    process.exit(1);
  }
  const keyOf = new Map((all as NoteRow[]).map((row) => [row.id, row.seed_key ?? row.id]));

  /** The same search the chat route runs, but with the secret key because there is no signed-in learner here. */
  async function matchesFor(message: string): Promise<NoteMatch[]> {
    const query = buildTsQuery(message);
    if (!query) return [];
    const { data } = await supabase.rpc("search_system_notes", {
      query_text: query,
      topic_filter: null,
      result_limit: MAX_NOTE_MATCHES,
    });
    return ((data ?? []) as NoteRow[]).map(({ id, title, rule }) => ({ id, title, rule }));
  }

  async function outcomeFor(message: string) {
    const matches = await matchesFor(message);
    let raw: unknown = null;
    let text = "";
    for await (const event of streamTutorReply({ level: "A1", history: [{ role: "user", content: message }], noteMatches: matches })) {
      if (event.type === "suggestion") raw = event.input;
      else if (event.type === "text") text += event.text;
    }
    const suggestion = raw === null ? null : parseSuggestion(raw, matches);
    const outcome =
      raw === null ? "none" : !suggestion ? "invalid" : suggestion.kind === "draft" ? "draft" : `existing:${keyOf.get(suggestion.noteId)}`;
    return { outcome, matched: matches.map((m) => keyOf.get(m.id)), text: text.replace(/\s+/g, " ").slice(0, 120), raw };
  }

  const jobs = cases.flatMap((testCase, index) => Array.from({ length: runs }, () => ({ testCase, index })));
  const results: { index: number; ok: boolean; outcome: string; matched: (string | undefined)[]; text: string }[] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: CONCURRENCY }, async () => {
      while (next < jobs.length) {
        const job = jobs[next++];
        try {
          const result = await outcomeFor(job.testCase.message);
          results.push({ index: job.index, ok: job.testCase.expect.includes(result.outcome), ...result });
        } catch (e) {
          results.push({ index: job.index, ok: false, outcome: `error: ${String(e).slice(0, 80)}`, matched: [], text: "" });
        }
      }
    }),
  );

  const kindOf = (expect: string[]) => (expect.includes("none") && expect.length === 1 ? "none" : expect[0].startsWith("existing") ? "existing" : "draft");
  const groups = new Map<string, { ok: number; total: number }>();
  for (const r of results) {
    const group = kindOf(cases[r.index].expect);
    const entry = groups.get(group) ?? { ok: 0, total: 0 };
    entry.total++;
    if (r.ok) entry.ok++;
    groups.set(group, entry);
  }

  const out = (line: string) => process.stdout.write(`${line}\n`);
  out(`\nNote suggestion eval: ${cases.length} cases x ${runs} run(s)\n`);
  for (const [group, { ok, total }] of [...groups.entries()].sort()) out(`  ${group.padEnd(9)} ${ok}/${total}`);
  const passed = results.filter((r) => r.ok).length;
  out(`  ${"overall".padEnd(9)} ${passed}/${results.length}\n`);

  const failures = results.filter((r) => !r.ok).sort((a, b) => a.index - b.index);
  if (failures.length > 0) out("Misses:");
  for (const f of failures) {
    out(`  - "${cases[f.index].message}"`);
    out(`      wanted ${cases[f.index].expect.join(" or ")}, got ${f.outcome}; search showed [${f.matched.join(", ")}]`);
  }
  process.exit(passed === results.length ? 0 : 2);
}

void main();
