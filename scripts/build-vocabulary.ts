/**
 * Builds the A1 word list (content/a1/vocabulary.json) in three steps:
 *
 *   npm run vocab -- collect          lesson words + content/a1/vocabulary-additions.json -> docs/vocabulary/draft.json
 *   npm run vocab -- submit [--yes]   one Batch API request per spelling and per phrase still missing from the list
 *                                     (without --yes it only prints the counts and an estimated cost; --pilot sends
 *                                     only a few hard words and phrases first, to check the answers cheaply)
 *   npm run vocab -- fetch            when the batch has ended: merges the results into vocabulary.json and writes
 *                                     docs/vocabulary/review.md with everything the owner should look at
 *
 * Lesson data always wins on the article, the plural and the meaning, because the quiz treats them as right answers;
 * where Claude disagrees, the review file says so. Words that fail are left out and are sent again by the next submit.
 * docs/ is local only (never committed). Needs ANTHROPIC_API_KEY in .env.local for submit and fetch.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type Anthropic from "@anthropic-ai/sdk";
import { getAnthropic } from "../lib/ai/client";
import { VOCABULARY_MODEL } from "../lib/ai/models";
import { costMicros } from "../lib/ai/pricing";
import {
  phraseSystemPrompt,
  buildVocabularySystemPrompt,
  phraseRequestText,
  phraseSchema,
  vocabularySearchSchema,
  wordRequestText,
  type VocabularySearchResult,
} from "../lib/ai/vocabulary-prompt";
import { Course } from "../lib/content/course-schema";
import { exampleShowsWord } from "../lib/content/vocabulary-checks";
import { Vocabulary, VocabularyEntry, type VocabularyItem } from "../lib/content/vocabulary-schema";
import { cleanInflections, cleanSenses, cleanTags } from "../lib/words/entry-content";

const root = process.cwd();
// VOCAB_LEVEL=a2 builds the A2 list: the words of the A2 lessons that the A1 list does not already have.
const level = process.env.VOCAB_LEVEL === "a2" ? "a2" : "a1";
const courseDir = join(root, "content", level);
const listFile = join(courseDir, "vocabulary.json");
const workDir = level === "a1" ? join(root, "docs", "vocabulary") : join(root, "docs", "vocabulary", level);
const draftFile = join(workDir, "draft.json");
const batchFile = join(workDir, "batch.json");
const reviewFile = join(workDir, "review.md");

const say = (text: string) => process.stdout.write(`${text}\n`);
const stop = (text: string): never => {
  process.stderr.write(`${text}\n`);
  process.exit(1);
};
const readJson = <T>(file: string): T => JSON.parse(readFileSync(file, "utf-8")) as T;
const writeJson = (file: string, data: unknown) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, "utf-8");

type LessonWord = { id: string; de: string; en: string; pos: string; article?: "der" | "die" | "das"; plural?: string };

/** A list item before Claude has filled it in. */
type DraftItem = {
  id: string;
  de: string;
  kind: "word" | "phrase";
  article?: "der" | "die" | "das";
  plural?: string;
  en?: string;
  /** The part of speech the lesson or the Goethe list gives, as a hint for Claude and for matching. */
  pos?: string;
  firstLesson: string | null;
  source: "lesson" | "goethe";
  spelling?: string;
};

const LESSON_POS: Record<string, string | undefined> = { noun: "noun", verb: "verb", adj: "adjective", adv: "adverb", number: "numeral" };

// "ät" is how @ is said aloud: worth knowing, but not a Dictionary word.
const PHRASE_IDS = new Set(["w.aet", "w.daily", "w.patient", "w.spitzen", "w.brigadeiro"]);
const isPhrase = (de: string) => /\s/.test(de.replace(/^sich\s+/, "")) || /[.!?]$/.test(de);
const spellingOf = (de: string) => de.replace(/^sich\s+/, "").toLowerCase();
const slug = (de: string) =>
  de
    .toLowerCase()
    .replaceAll("ä", "ae")
    .replaceAll("ö", "oe")
    .replaceAll("ü", "ue")
    .replaceAll("ß", "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

function collect() {
  const course = Course.parse(readJson(join(courseDir, "course.json")));
  const items: DraftItem[] = [];
  const ids = new Set<string>();
  // A word the A1 list already has keeps its A1 entry, so a later level only lists new words.
  if (level !== "a1") for (const item of Vocabulary.parse(readJson(join(root, "content", "a1", "vocabulary.json"))).items) ids.add(item.id);

  for (const lessonId of course.modules.flatMap((module) => module.lessonIds)) {
    const lesson = readJson<{ words: LessonWord[] }>(join(courseDir, "lessons", `${lessonId}.json`));
    for (const word of lesson.words) {
      if (ids.has(word.id)) continue;
      ids.add(word.id);
      const kind = word.pos === "phrase" || isPhrase(word.de) || PHRASE_IDS.has(word.id) ? "phrase" : "word";
      items.push({
        id: word.id,
        de: word.de,
        kind,
        article: word.article,
        plural: word.plural,
        en: word.en,
        pos: kind === "word" ? LESSON_POS[word.pos] : undefined,
        firstLesson: lessonId,
        source: "lesson",
        spelling: kind === "word" ? spellingOf(word.de) : undefined,
      });
    }
  }

  const additionsFile = join(courseDir, "vocabulary-additions.json");
  const { words } = existsSync(additionsFile) ? readJson<{ words: string[] }>(additionsFile) : { words: [] };
  for (const raw of words) {
    const match = raw.match(/^(der|die|das)\s+(.+)$/);
    const article = match?.[1] as DraftItem["article"];
    const de = match ? match[2] : raw;
    const kind = isPhrase(de) ? "phrase" : "word";
    let id = `w.${slug(de)}`;
    if (ids.has(id)) id = `w.${slug(de)}-${article ?? (kind === "phrase" ? "phrase" : "a1")}`;
    if (ids.has(id)) stop(`Two words would share the id ${id}. Give one of them a different id by hand.`);
    ids.add(id);
    items.push({
      id,
      de,
      kind,
      article,
      pos: article ? "noun" : de.startsWith("sich ") ? "verb" : undefined,
      firstLesson: null,
      source: "goethe",
      spelling: kind === "word" ? spellingOf(de) : undefined,
    });
  }

  mkdirSync(workDir, { recursive: true });
  writeJson(draftFile, items);
  const count = (kind: string, source: string) => items.filter((item) => item.kind === kind && item.source === source).length;
  say(`Draft written to docs/vocabulary/draft.json: ${items.length} items.`);
  say(`  lessons: ${count("word", "lesson")} words, ${count("phrase", "lesson")} phrases`);
  say(`  Goethe list: ${count("word", "goethe")} words, ${count("phrase", "goethe")} phrases`);
  say(`  ${new Set(items.filter((item) => item.spelling).map((item) => item.spelling)).size} spellings to look up`);
}

function existingList() {
  return existsSync(listFile) ? Vocabulary.parse(readJson(listFile)) : { spellings: {}, items: [] };
}

type BatchState = { id: string; requests: Record<string, { type: "spelling"; spelling: string } | { type: "phrase"; de: string }> };

/** Hard cases for a cheap first run: irregular, separable, modal and reflexive verbs, shared spellings, both genders. */
const PILOT_SPELLINGS = ["sein", "aufstehen", "können", "essen", "anziehen", "bekannte", "fahren", "bank", "tag", "ja"];
const PILOT_PHRASES = 5;

async function submit(isConfirmed: boolean, isPilot: boolean) {
  if (!existsSync(draftFile)) stop("Run collect first.");
  const draft = readJson<DraftItem[]>(draftFile);
  const list = existingList();
  const done = new Set(list.items.map((item) => item.id));
  const todo = draft.filter((item) => !done.has(item.id));

  const bySpelling = new Map<string, DraftItem[]>();
  for (const item of todo.filter((item) => item.kind === "word")) bySpelling.set(item.spelling!, [...(bySpelling.get(item.spelling!) ?? []), item]);
  let phrases = [...new Map(todo.filter((item) => item.kind === "phrase").map((item) => [item.de, item])).values()];
  if (isPilot) {
    for (const spelling of [...bySpelling.keys()]) if (!PILOT_SPELLINGS.includes(spelling)) bySpelling.delete(spelling);
    phrases = phrases.slice(0, PILOT_PHRASES);
  }

  const wordSystem = buildVocabularySystemPrompt(level.toUpperCase());
  const requests: Anthropic.Messages.Batches.BatchCreateParams.Request[] = [];
  const state: BatchState = { id: "", requests: {} };

  // The system prompt is the same for every request, so it is cached (one hour, as batches can take a while).
  const params = (system: string, text: string, format: ReturnType<typeof zodOutputFormat>) => ({
    model: VOCABULARY_MODEL,
    max_tokens: 16000,
    system: [{ type: "text" as const, text: system, cache_control: { type: "ephemeral" as const, ttl: "1h" as const } }],
    messages: [{ role: "user" as const, content: text }],
    output_config: { effort: "medium" as const, format },
  });

  [...bySpelling].forEach(([spelling, listed], index) => {
    const customId = `s-${index}`;
    state.requests[customId] = { type: "spelling", spelling };
    requests.push({ custom_id: customId, params: params(wordSystem, wordRequestText(spelling, listed), zodOutputFormat(vocabularySearchSchema)) });
  });
  phrases.forEach((item, index) => {
    const customId = `p-${index}`;
    state.requests[customId] = { type: "phrase", de: item.de };
    requests.push({ custom_id: customId, params: params(phraseSystemPrompt(level.toUpperCase()),phraseRequestText(item.de, item.en), zodOutputFormat(phraseSchema)) });
  });

  // A rough estimate at batch prices (half the normal price): about 1,500 tokens in and 2,000 out per word, 300 and 500 per phrase.
  // Priced per request: one large sum would be priced as a long prompt, which costs more.
  const estimate =
    ((bySpelling.size * costMicros(VOCABULARY_MODEL, { input_tokens: 1500, output_tokens: 2000 }) +
      phrases.length * costMicros(VOCABULARY_MODEL, { input_tokens: 300, output_tokens: 500 })) /
      1e6) *
    0.5;
  say(`${bySpelling.size} spellings and ${phrases.length} phrases to send (${requests.length} requests) to ${VOCABULARY_MODEL}.`);
  say(`Estimated cost: about €${estimate.toFixed(2)} at batch prices.`);
  if (requests.length === 0) return;
  if (!isConfirmed) {
    say("Nothing sent. Run again with --yes to submit the batch.");
    return;
  }

  const batch = await getAnthropic().messages.batches.create({ requests });
  state.id = batch.id;
  writeJson(batchFile, state);
  say(`Batch ${batch.id} submitted. Run fetch once it has ended (usually within an hour).`);
}

/** Cleans one entry the way a live Dictionary search does. */
function cleanEntry(entry: VocabularySearchResult["entries"][number]): VocabularyEntry & { theme: string } {
  return {
    lemma: entry.lemma.trim(),
    article: entry.article,
    plural: entry.plural,
    partOfSpeech: entry.partOfSpeech,
    english: entry.english.trim(),
    forms: [...new Set([entry.lemma, ...entry.forms].map((form) => form.trim()).filter(Boolean))],
    note: entry.note?.trim() || null,
    tags: cleanTags(entry.tags),
    senses: cleanSenses(entry.senses),
    inflections: cleanInflections(entry.inflections),
    theme: entry.theme,
  };
}

/** Folds a second entry for the same word into the first: its meanings, forms and tags are added, up to the usual limits. */
function mergeInto(first: ReturnType<typeof cleanEntry>, second: ReturnType<typeof cleanEntry>) {
  if (first.english !== second.english) first.english = `${first.english}; ${second.english}`;
  first.senses = cleanSenses([...first.senses, ...second.senses]);
  first.forms = [...new Set([...first.forms, ...second.forms])];
  first.tags = cleanTags([...first.tags, ...second.tags]);
  first.note ??= second.note;
}

/**
 * Fixes the owner approved after reviewing the batch, applied every time the list is built so a rebuild keeps them.
 * Keyed by spelling, then lemma.
 */
const CORRECTIONS: Record<string, Record<string, (entry: ReturnType<typeof cleanEntry>) => void>> = {
  // Merged with der Radler (cyclist); das Radler, the lesson word, is only the drink.
  radler: {
    Radler: (entry) => {
      entry.english = "shandy, beer with lemonade";
      entry.senses = entry.senses.filter((sense) => !sense.meaning.startsWith("cyclist"));
    },
  },
  // An interjection, written in lowercase.
  tschüss: {
    Tschüss: (entry) => {
      entry.lemma = "tschüss";
      entry.forms = [...new Set(entry.forms.map((form) => (form === "Tschüss" ? "tschüss" : form)))];
    },
  },
  ihr: { ihr: (entry) => void (entry.english = "you (plural); her, their") },
};

function applyCorrections(spellings: Record<string, ReturnType<typeof cleanEntry>[]>) {
  for (const [spelling, byLemma] of Object.entries(CORRECTIONS)) {
    for (const entry of spellings[spelling] ?? []) byLemma[entry.lemma]?.(entry);
  }
}

const COMPATIBLE_POS: Record<string, string[]> = { adverb: ["adverb", "adjective"], adjective: ["adjective", "adverb"] };

/** Which of a spelling's entries is this list word: same lemma, then the part of speech and article the list gives. */
function pickEntry(item: DraftItem, entries: (VocabularyEntry & { theme: string })[]) {
  const bare = item.de.replace(/^sich\s+/, "");
  const sameLemma = entries.filter((entry) => entry.lemma.toLowerCase() === bare.toLowerCase());
  const pool = sameLemma.length ? sameLemma : entries;
  const posFits = (entry: VocabularyEntry) => !item.pos || (COMPATIBLE_POS[item.pos] ?? [item.pos]).includes(entry.partOfSpeech);
  const fits = (entry: VocabularyEntry) => posFits(entry) && (!item.article || entry.article === item.article);
  // A noun used for both genders (der and die Bekannte) is one entry, so a list word may differ from it in the article.
  return pool.find((entry) => entry.lemma === bare && fits(entry)) ?? pool.find(fits) ?? pool.find(posFits) ?? (item.pos ? undefined : pool[0]);
}

/** Nouns the list has with both der and die (die Bekannte, der Bekannte): their one entry keeps Claude's article. */
function bothGenders(draft: DraftItem[]): Set<string> {
  const articles = new Map<string, Set<string>>();
  for (const item of draft) if (item.spelling && item.article) articles.set(item.spelling, (articles.get(item.spelling) ?? new Set()).add(item.article));
  return new Set([...articles].filter(([, set]) => set.size > 1).map(([spelling]) => spelling));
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

  const draft = readJson<DraftItem[]>(draftFile);
  const list = existingList();
  const spellings: Record<string, (VocabularyEntry & { theme: string })[]> = {};
  const phrases = new Map<string, ReturnType<typeof phraseSchema.parse>>();
  const failures: string[] = [];
  const merged: string[] = [];
  let cost = 0;

  for await (const result of await client.messages.batches.results(state.id)) {
    const request = state.requests[result.custom_id];
    const label = request.type === "spelling" ? request.spelling : request.de;
    if (result.result.type !== "succeeded") {
      failures.push(`${label}: ${result.result.type}`);
      continue;
    }
    const message = result.result.message;
    cost += costMicros(message.model, message.usage) * 0.5;
    const text = message.content.find((block) => block.type === "text")?.text;
    if (message.stop_reason === "refusal" || !text) {
      failures.push(`${label}: no answer (${message.stop_reason})`);
      continue;
    }
    try {
      if (request.type === "spelling") {
        const parsed = vocabularySearchSchema.parse(JSON.parse(text));
        if (!parsed.isGermanWord) failures.push(`${label}: Claude says this is not a German word`);
        else {
          // The Dictionary keeps one entry per lemma and part of speech; Claude sometimes splits one (der and die Bekannte).
          const kept: ReturnType<typeof cleanEntry>[] = [];
          for (const entry of parsed.entries.filter((entry) => entry.lemma.trim()).map(cleanEntry)) {
            const twin = kept.find((other) => other.lemma === entry.lemma && other.partOfSpeech === entry.partOfSpeech);
            if (!twin) kept.push(entry);
            else {
              merged.push(`${entry.lemma} (${entry.partOfSpeech}): "${twin.english}" and "${entry.english}" made one entry`);
              mergeInto(twin, entry);
            }
          }
          spellings[request.spelling] = kept;
        }
      } else {
        phrases.set(request.de, phraseSchema.parse(JSON.parse(text)));
      }
    } catch (error) {
      failures.push(`${label}: unusable answer (${error instanceof Error ? error.message.slice(0, 120) : String(error)})`);
    }
  }

  applyCorrections(spellings);

  const review = { article: [] as string[], plural: [] as string[], pluralOnly: [] as string[], examples: [] as string[], unmatched: [] as string[], spelling: [] as string[] };
  const items: VocabularyItem[] = [...list.items];
  const allSpellings: Record<string, VocabularyEntry[]> = { ...list.spellings };
  const known = new Set(items.map((item) => item.id));
  const twoGenders = bothGenders(draft);

  for (const item of draft.filter((item) => !known.has(item.id))) {
    if (item.kind === "phrase") {
      const phrase = phrases.get(item.de);
      if (!phrase) continue;
      items.push({
        id: item.id,
        de: item.de,
        kind: "phrase",
        en: item.en ?? phrase.english.trim(),
        firstLesson: item.firstLesson,
        source: item.source,
        theme: phrase.theme,
        phrase: { use: phrase.use.trim(), german: phrase.german.trim(), english: phrase.exampleEnglish.trim() },
      });
      continue;
    }

    const entries = spellings[item.spelling!];
    if (!entries) continue;
    const entry = pickEntry(item, entries);
    if (!entry) {
      review.unmatched.push(`${item.article ? `${item.article} ` : ""}${item.de} (${item.pos}): found only ${entries.map((e) => `${e.lemma} (${e.partOfSpeech})`).join(", ")}`);
      continue;
    }

    // Lesson data wins; a disagreement is reported, never silently changed.
    // Only a singular noun with its plural (das Radler, die Radler) sets the entry's article; a lesson word used in the
    // plural (die Schuhe) keeps its own article for the quiz and leaves the singular entry (der Schuh) alone.
    if (item.article && !item.plural && entry.article !== item.article) {
      review.pluralOnly.push(`${item.article} ${item.de}: the entry is ${entry.article ?? ""} ${entry.lemma}.`);
    } else if (item.article && entry.article !== item.article && !twoGenders.has(item.spelling!)) {
      review.article.push(`${item.de}: the lesson says ${item.article}, Claude said ${entry.article ?? "none"}. Kept ${item.article}.`);
      entry.article = item.article;
    }
    if (item.plural && entry.plural !== item.plural) {
      review.plural.push(`${item.de}: the lesson says ${item.plural}, Claude said ${entry.plural ?? "none"}. Kept ${item.plural}.`);
      entry.plural = item.plural;
    }
    const bare = item.de.replace(/^sich\s+/, "");
    if (entry.lemma !== bare && entry.lemma !== item.de) review.spelling.push(`${item.de}: the entry is spelled ${entry.lemma}.`);
    for (const sense of entry.senses) {
      if (!exampleShowsWord(sense.german, sense.focus)) review.examples.push(`${entry.lemma}: "${sense.german}" does not show "${sense.focus ?? ""}"`);
    }

    items.push({
      id: item.id,
      de: item.de,
      kind: "word",
      article: item.article ?? entry.article ?? undefined,
      plural: item.plural ?? entry.plural ?? undefined,
      en: item.en ?? entry.english,
      firstLesson: item.firstLesson,
      source: item.source,
      theme: entry.theme as VocabularyItem["theme"],
      spelling: item.spelling,
      entry: { lemma: entry.lemma, partOfSpeech: entry.partOfSpeech },
    });
  }

  for (const [spelling, entries] of Object.entries(spellings)) {
    // Parsing drops the theme, which belongs to the list word, not to the shared entry.
    allSpellings[spelling] = entries.map((entry) => VocabularyEntry.parse(entry));
  }

  // Keep the draft's order: course order first, then the Goethe-list words.
  const order = new Map(draft.map((item, index) => [item.id, index]));
  items.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  writeJson(listFile, Vocabulary.parse({ spellings: Object.fromEntries(Object.entries(allSpellings).sort(([a], [b]) => a.localeCompare(b, "de"))), items }));

  const missing = draft.filter((item) => !items.some((done) => done.id === item.id));
  const section = (title: string, lines: string[]) => (lines.length ? [`## ${title} (${lines.length})`, "", ...lines.map((line) => `- ${line}`), ""] : []);
  writeFileSync(
    reviewFile,
    [
      "# A1 word list: things to review",
      "",
      `${items.length} of ${draft.length} items are in content/a1/vocabulary.json. Batch cost about €${(cost / 1e6).toFixed(3)}.`,
      "",
      ...section("Failed requests (sent again by the next submit)", failures),
      ...section("Not in the list yet (the right entry was not found)", review.unmatched),
      ...section("Entries Claude split in two (merged into one)", merged),
      ...section("Article: the lesson and Claude disagree", review.article),
      ...section("Plural: the lesson and Claude disagree", review.plural),
      ...section("Plural or partner forms (no change; the list word keeps its own article for the quiz)", review.pluralOnly),
      ...section("Spelled differently from the lesson", review.spelling),
      ...section("Example sentences that do not show the word", review.examples),
      ...section("Still missing", missing.map((item) => `${item.de} (${item.id})`)),
    ].join("\n"),
    "utf-8",
  );
  say(`${items.length} of ${draft.length} items in content/a1/vocabulary.json; ${missing.length} missing. Cost about €${(cost / 1e6).toFixed(3)}.`);
  say("Review: docs/vocabulary/review.md");
}

async function main() {
  const command = process.argv[2];
  if (command === "collect") collect();
  else if (command === "submit") await submit(process.argv.includes("--yes"), process.argv.includes("--pilot"));
  else if (command === "fetch") await fetchResults();
  else stop("Usage: npm run vocab -- collect | submit [--pilot] [--yes] | fetch");
}

void main();
