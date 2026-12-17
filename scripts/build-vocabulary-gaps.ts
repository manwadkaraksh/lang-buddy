/**
 * Writes the A1 quiz's fill-the-gap questions (content/a1/vocabulary-gaps.json), one per word of the A1 word list:
 *
 *   npm run vocab:gaps -- submit [--pilot] [--yes]   one Batch API request per word that has no question yet (without
 *                                                    --yes it only prints the counts and an estimated cost; --pilot
 *                                                    sends a few hard words first)
 *   npm run vocab:gaps -- fetch                      when the batch has ended: checks each question in code, keeps the
 *                                                    good ones and writes docs/vocabulary/gaps-review.md
 *   npm run vocab:gaps -- check [--yes]              a second Haiku pass over the questions not checked yet: which options
 *                                                    fit the sentence and its English (what the learner sees)
 *   npm run vocab:gaps -- fetch-check                drops every question where a wrong option fits too (the next submit
 *                                                    writes it again) and marks the rest as checked
 *
 * A question that fails a check is left out and sent again by the next submit. Needs ANTHROPIC_API_KEY in .env.local.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropic } from "../lib/ai/client";
import { VOCABULARY_MODEL } from "../lib/ai/models";
import { costMicros } from "../lib/ai/pricing";
import { GAP_CHECK_PROMPT, GAP_SYSTEM_PROMPT, gapCheckRequestText, gapCheckSchema, gapRequestText, gapSchema } from "../lib/ai/vocabulary-gap-prompt";
import { checkGap } from "../lib/content/vocabulary-checks";
import { Vocabulary, VocabularyGaps, type VocabularyEntry, type VocabularyGap, type VocabularyItem } from "../lib/content/vocabulary-schema";

const root = process.cwd();
// VOCAB_LEVEL=a2 writes the questions of the A2 list.
const level = process.env.VOCAB_LEVEL === "a2" ? "a2" : "a1";
const listFile = join(root, "content", level, "vocabulary.json");
const gapsFile = join(root, "content", level, "vocabulary-gaps.json");
const workDir = level === "a1" ? join(root, "docs", "vocabulary") : join(root, "docs", "vocabulary", level);
const batchFile = join(workDir, "gaps-batch.json");
const checkBatchFile = join(workDir, "gaps-check-batch.json");
const reviewFile = join(workDir, "gaps-review.md");

const say = (text: string) => process.stdout.write(`${text}\n`);
const stop = (text: string): never => {
  process.stderr.write(`${text}\n`);
  process.exit(1);
};
const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, "utf-8")) as T;
const writeJson = (file: string, data: unknown) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, "utf-8");

const list = Vocabulary.parse(readJson(listFile));

function existingGaps(): Record<string, VocabularyGap> {
  return existsSync(gapsFile) ? VocabularyGaps.parse(readJson(gapsFile)).gaps : {};
}

/** The Dictionary entry a list word points to. */
function entryOf(item: VocabularyItem): VocabularyEntry {
  const entry = list.spellings[item.spelling!]?.find((e) => e.lemma === item.entry!.lemma && e.partOfSpeech === item.entry!.partOfSpeech);
  return entry ?? stop(`No entry for ${item.id}; run npm run content:validate.`);
}

/** Hard cases for a cheap first run: irregular, separable and reflexive verbs, an adjective, two meanings, a pronoun, small words. */
const PILOT_IDS = ["w.brot", "w.fahren", "w.aufstehen", "w.schoen", "w.bank", "w.sie-she", "w.bahnhof", "w.sich-anziehen", "w.mit", "w.vielleicht"];

type BatchState = { id: string; requests: Record<string, string> };

async function submit(isConfirmed: boolean, isPilot: boolean) {
  const done = existingGaps();
  let todo = list.items.filter((item) => item.kind === "word" && !done[item.id]);
  if (isPilot) todo = todo.filter((item) => PILOT_IDS.includes(item.id));

  const state: BatchState = { id: "", requests: {} };
  const requests: Anthropic.Messages.Batches.BatchCreateParams.Request[] = todo.map((item, index) => {
    const entry = entryOf(item);
    const customId = `g-${index}`;
    state.requests[customId] = item.id;
    return {
      custom_id: customId,
      params: {
        model: VOCABULARY_MODEL,
        max_tokens: 16000,
        // The same system prompt for every request, cached for an hour, as batches can take a while.
        system: [{ type: "text" as const, text: GAP_SYSTEM_PROMPT.replaceAll("A1", level.toUpperCase()), cache_control: { type: "ephemeral" as const, ttl: "1h" as const } }],
        messages: [
          {
            role: "user" as const,
            content: gapRequestText({ de: item.de, article: item.article, partOfSpeech: entry.partOfSpeech, english: item.en, example: entry.senses[0].german }),
          },
        ],
        output_config: { effort: "medium" as const, format: zodOutputFormat(gapSchema) },
      },
    };
  });

  // Priced per request at batch prices (half the normal price): about 800 tokens in and 1,200 out each.
  const estimate = (requests.length * costMicros(VOCABULARY_MODEL, { input_tokens: 800, output_tokens: 1200 }) * 0.5) / 1e6;
  say(`${requests.length} words to send to ${VOCABULARY_MODEL}. Estimated cost: about €${estimate.toFixed(2)} at batch prices.`);
  if (requests.length === 0) return;
  if (!isConfirmed) {
    say("Nothing sent. Run again with --yes to submit the batch.");
    return;
  }
  mkdirSync(workDir, { recursive: true });
  const batch = await getAnthropic().messages.batches.create({ requests });
  state.id = batch.id;
  writeJson(batchFile, state);
  say(`Batch ${batch.id} submitted. Run fetch once it has ended (usually within an hour).`);
}

async function fetchResults() {
  if (!existsSync(batchFile)) stop("No batch submitted yet.");
  const state = readJson<BatchState>(batchFile);
  const client = getAnthropic();
  const batch = await client.messages.batches.retrieve(state.id);
  if (batch.processing_status !== "ended") {
    const counts = batch.request_counts;
    stop(`Batch ${state.id} is ${batch.processing_status}: ${counts.processing} processing, ${counts.succeeded} done, ${counts.errored} failed.`);
  }

  const gaps = existingGaps();
  const byId = new Map(list.items.map((item) => [item.id, item]));
  const failures: string[] = [];
  const rejected: string[] = [];
  let cost = 0;
  let added = 0;

  for await (const result of await client.messages.batches.results(state.id)) {
    const item = byId.get(state.requests[result.custom_id])!;
    if (result.result.type !== "succeeded") {
      failures.push(`${item.de} (${item.id}): ${result.result.type}`);
      continue;
    }
    const message = result.result.message;
    cost += costMicros(message.model, message.usage) * 0.5;
    const text = message.content.find((block) => block.type === "text")?.text;
    if (message.stop_reason === "refusal" || !text) {
      failures.push(`${item.de} (${item.id}): no answer (${message.stop_reason})`);
      continue;
    }
    const parsed = gapSchema.safeParse(JSON.parse(text));
    if (!parsed.success) {
      failures.push(`${item.de} (${item.id}): unusable answer`);
      continue;
    }
    const gap: VocabularyGap = {
      sentence: parsed.data.sentence.trim(),
      english: parsed.data.english.trim(),
      answer: parsed.data.answer.trim(),
      wrong: parsed.data.wrong.map((wrong) => ({ option: wrong.option.trim(), whyNot: wrong.whyNot.trim() })),
      explanation: parsed.data.explanation.trim(),
    };
    const problems = checkGap(gap, entryOf(item));
    if (problems.length) {
      rejected.push(`${item.de} (${item.id}): ${problems.join("; ")}. "${gap.sentence}" → ${gap.answer}`);
      continue;
    }
    gaps[item.id] = gap;
    added += 1;
  }

  const ordered = Object.fromEntries(list.items.filter((item) => gaps[item.id]).map((item) => [item.id, gaps[item.id]]));
  writeJson(gapsFile, VocabularyGaps.parse({ gaps: ordered }));

  const words = list.items.filter((item) => item.kind === "word").length;
  const section = (title: string, lines: string[]) => (lines.length ? [`## ${title} (${lines.length})`, "", ...lines.map((line) => `- ${line}`), ""] : []);
  writeFileSync(
    reviewFile,
    [
      "# A1 fill-the-gap questions: things to review",
      "",
      `${Object.keys(ordered).length} of ${words} words have a question (${added} added now). Batch cost about €${(cost / 1e6).toFixed(3)}.`,
      "",
      ...section("Failed requests (sent again by the next submit)", failures),
      ...section("Left out by the checks (sent again by the next submit)", rejected),
    ].join("\n"),
    "utf-8",
  );
  say(`${Object.keys(ordered).length} of ${words} words have a question (${added} added). ${rejected.length} left out, ${failures.length} failed. Cost about €${(cost / 1e6).toFixed(3)}.`);
  say("Review: docs/vocabulary/gaps-review.md");
}

/** The options as the quiz shows them, in a fixed order (the quiz shuffles its own). */
const optionsOf = (gap: VocabularyGap) => [gap.answer, ...gap.wrong.map((wrong) => wrong.option)].sort((a, b) => a.localeCompare(b, "de"));

async function check(isConfirmed: boolean) {
  const gaps = existingGaps();
  const todo = Object.entries(gaps).filter(([, gap]) => !gap.isChecked);
  const state: BatchState = { id: "", requests: {} };
  const requests: Anthropic.Messages.Batches.BatchCreateParams.Request[] = todo.map(([id, gap], index) => {
    const customId = `c-${index}`;
    state.requests[customId] = id;
    return {
      custom_id: customId,
      params: {
        model: VOCABULARY_MODEL,
        max_tokens: 4000,
        system: [{ type: "text" as const, text: GAP_CHECK_PROMPT.replaceAll("A1", level.toUpperCase()), cache_control: { type: "ephemeral" as const, ttl: "1h" as const } }],
        messages: [{ role: "user" as const, content: gapCheckRequestText({ sentence: gap.sentence, english: gap.english, options: optionsOf(gap) }) }],
        output_config: { effort: "medium" as const, format: zodOutputFormat(gapCheckSchema) },
      },
    };
  });
  const estimate = (requests.length * costMicros(VOCABULARY_MODEL, { input_tokens: 350, output_tokens: 600 }) * 0.5) / 1e6;
  say(`${requests.length} questions to check with ${VOCABULARY_MODEL}. Estimated cost: about €${estimate.toFixed(2)} at batch prices.`);
  if (requests.length === 0) return;
  if (!isConfirmed) {
    say("Nothing sent. Run again with --yes to submit the check.");
    return;
  }
  const batch = await getAnthropic().messages.batches.create({ requests });
  state.id = batch.id;
  writeJson(checkBatchFile, state);
  say(`Check batch ${batch.id} submitted. Run fetch-check once it has ended.`);
}

async function fetchCheck() {
  if (!existsSync(checkBatchFile)) stop("No check submitted yet.");
  const state = readJson<BatchState>(checkBatchFile);
  const client = getAnthropic();
  const batch = await client.messages.batches.retrieve(state.id);
  if (batch.processing_status !== "ended") stop(`Check batch ${state.id} is ${batch.processing_status}.`);

  const gaps = existingGaps();
  const byId = new Map(list.items.map((item) => [item.id, item]));
  const dropped: string[] = [];
  const unchecked: string[] = [];
  let cost = 0;
  let passed = 0;
  for await (const result of await client.messages.batches.results(state.id)) {
    const id = state.requests[result.custom_id];
    const gap = gaps[id];
    if (!gap) continue;
    const text = result.result.type === "succeeded" ? result.result.message.content.find((block) => block.type === "text")?.text : undefined;
    if (result.result.type === "succeeded") cost += costMicros(result.result.message.model, result.result.message.usage) * 0.5;
    const parsed = text ? gapCheckSchema.safeParse(JSON.parse(text)) : null;
    if (!parsed?.success) {
      unchecked.push(`${byId.get(id)?.de} (${id})`);
      continue;
    }
    const fitting = new Set(parsed.data.fitting.map((option) => option.trim().toLowerCase()));
    const alsoFit = gap.wrong.filter((wrong) => fitting.has(wrong.option.toLowerCase())).map((wrong) => wrong.option);
    if (alsoFit.length || !fitting.has(gap.answer.toLowerCase())) {
      dropped.push(
        `${byId.get(id)?.de} (${id}): "${gap.sentence}" (${gap.english}) → ${gap.answer}; ${alsoFit.length ? `also fits: ${alsoFit.join(", ")}` : "the answer does not fit"}`,
      );
      delete gaps[id];
      continue;
    }
    gaps[id] = { ...gap, isChecked: true };
    passed += 1;
  }

  const ordered = Object.fromEntries(list.items.filter((item) => gaps[item.id]).map((item) => [item.id, gaps[item.id]]));
  writeJson(gapsFile, VocabularyGaps.parse({ gaps: ordered }));
  const section = (title: string, lines: string[]) => (lines.length ? [`## ${title} (${lines.length})`, "", ...lines.map((line) => `- ${line}`), ""] : []);
  writeFileSync(
    join(workDir, "gaps-check-review.md"),
    [
      "# A1 fill-the-gap questions: second check",
      "",
      `${passed} passed. Cost about €${(cost / 1e6).toFixed(3)}.`,
      "",
      ...section("Dropped (sent again by the next submit)", dropped),
      ...section("Not checked (sent again by the next check)", unchecked),
    ].join("\n"),
    "utf-8",
  );
  say(`${passed} passed, ${dropped.length} dropped, ${unchecked.length} not checked. Cost about €${(cost / 1e6).toFixed(3)}.`);
  say("Review: docs/vocabulary/gaps-check-review.md");
}

async function main() {
  const command = process.argv[2];
  if (command === "submit") await submit(process.argv.includes("--yes"), process.argv.includes("--pilot"));
  else if (command === "fetch") await fetchResults();
  else if (command === "check") await check(process.argv.includes("--yes"));
  else if (command === "fetch-check") await fetchCheck();
  else stop("Usage: npm run vocab:gaps -- submit [--pilot] [--yes] | fetch | check [--yes] | fetch-check");
}

void main();
