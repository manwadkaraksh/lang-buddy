import { cleanWrongOptions, explanationOr, optionNotesFor, shuffle, type Random } from "@/lib/quiz/build-questions";
import { BLANK_MARK, type NoteBlankQuestion, type NoteQuestionFormat } from "@/lib/quiz/types";
import { normalizeForSearch } from "@/lib/words/list";
import { MAX_TABLE_QUESTIONS_PER_NOTE, WRONG_OPTIONS } from "@/lib/quiz/config";
import type { Note } from "@/lib/notes/types";

// Questions taken from notes (PRD 8.8). The right answer is always text from the note itself:
// a cell of its conjugation table, or a word of one of its example sentences.

const PRONOUNS = ["ich", "du", "er/sie/es", "wir", "ihr", "sie/sie"];

export type ConjugationTable = {
  tenses: string[];
  rows: { pronoun: string; cells: string[] }[];
};

/**
 * How a pronoun is shown in a conjugation question: ihr and sie/Sie carry what they mean, because each is two or three different people
 * (the row of the table says which verb ending, not which person the learner is being asked about).
 */
export function describePronoun(pronoun: string): string {
  switch (pronoun.toLowerCase()) {
    case "ihr":
      return "ihr (you all)";
    case "sie/sie":
      return "sie / Sie (they, or you formal)";
    default:
      return pronoun;
  }
}

const stripMarks = (cell: string) => cell.replace(/[*_`]/g, "").trim();

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map(stripMarks);
}

const isDivider = (line: string) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);

/**
 * Finds the tutor's conjugation table in a note body: a header row (an empty first cell, then tenses such as Present
 * or Perfect) and rows that start with ich, du, er/sie/es, wir, ihr, sie/Sie. Returns null for any other body,
 * including other kinds of table.
 */
export function parseConjugationTable(body: string): ConjugationTable | null {
  const lines = body.replace(/\r\n/g, "\n").split("\n");
  for (let i = 0; i + 2 < lines.length; i++) {
    if (!lines[i].includes("|") || !isDivider(lines[i + 1])) continue;
    const header = splitRow(lines[i]);
    const tenses = header.slice(1);
    if (header[0] !== "" || tenses.length === 0 || tenses.some((tense) => tense === "")) continue;

    const rows: ConjugationTable["rows"] = [];
    for (let j = i + 2; j < lines.length && lines[j].includes("|"); j++) {
      const cells = splitRow(lines[j]);
      if (!PRONOUNS.includes(cells[0].toLowerCase())) continue;
      rows.push({ pronoun: cells[0], cells: tenses.map((_, k) => cells[k + 1] ?? "") });
    }
    if (rows.length >= 3) return { tenses, rows };
  }
  return null;
}

/**
 * "Present of gehen" for a table whose header says only the tense. A header that already names the verb ("Past of sein",
 * in a note about two verbs) is used as it is.
 */
function tenseLabel(tense: string, verb: string): string {
  return / of /i.test(tense) ? tense : `${tense} of ${verb}`;
}

/** The verb a conjugation note is about, from its title ("Conjugation of gehen"), or the whole title. */
export function verbOfNote(note: Note): string {
  return note.title.replace(/^conjugation of\s+/i, "").trim() || note.title;
}

/** Can this note be quizzed? It needs an example sentence, or a conjugation table. */
export function isNoteQuizzable(note: Pick<Note, "examples" | "body">): boolean {
  return note.examples.length > 0 || parseConjugationTable(note.body) !== null;
}

/**
 * Up to `count` questions from a note's conjugation table, for example "du ___" with the hint "Present of gehen".
 * The answer is a cell of the table; the wrong options are other cells of the same table (other persons or tenses of
 * the same verb), never the same text as the answer. Returns none for a note without a table.
 */
export function tableQuestions(note: Note, count: number, random: Random = Math.random): NoteBlankQuestion[] {
  const table = parseConjugationTable(note.body);
  if (!table) return [];
  const verb = verbOfNote(note);

  const cells = table.rows.flatMap((row, r) =>
    table.tenses.map((tense, t) => ({ row, tense, answer: row.cells[t], r, t })).filter((cell) => cell.answer !== ""),
  );
  const questions: NoteBlankQuestion[] = [];
  for (const cell of shuffle(cells, random)) {
    if (questions.length >= Math.min(count, MAX_TABLE_QUESTIONS_PER_NOTE)) break;
    // The same person in other tenses, and the same tense for other persons: the mix-ups learners really make.
    const near = cells.filter((other) => other !== cell && (other.r === cell.r || other.t === cell.t));
    const far = cells.filter((other) => other !== cell && other.r !== cell.r && other.t !== cell.t);
    const wrong = cleanWrongOptions(
      [...shuffle(near, random), ...shuffle(far, random)].map((other) => other.answer),
      cell.answer,
    ).slice(0, WRONG_OPTIONS);
    if (wrong.length < WRONG_OPTIONS) continue;

    questions.push({
      kind: "note_blank",
      id: "",
      topic: note.topic,
      noteId: note.id,
      noteTitle: note.title,
      sentence: `${describePronoun(cell.row.pronoun)} ${BLANK_MARK}`,
      hint: tenseLabel(cell.tense, verb),
      options: shuffle([cell.answer, ...wrong], random),
      answer: cell.answer,
      explanation: `${cell.row.pronoun} ${cell.answer}: ${tenseLabel(cell.tense, verb).toLowerCase()}.`,
    });
  }
  return questions;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The example sentence with `answer` replaced by the gap, or null unless the answer is a whole word (or words) that
 * occurs exactly once in it. So the right answer is provably text from the note, whatever Claude says.
 */
export function blankOut(german: string, answer: string): string | null {
  const word = answer.trim();
  if (!word) return null;
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(word)}(?![\\p{L}\\p{N}])`, "gu");
  const matches = german.match(pattern);
  if (!matches || matches.length !== 1) return null;
  return german.replace(pattern, BLANK_MARK);
}

/** A note the topic quiz is built around, with how many questions it should give. `index` is its position in the request. */
export type TopicRequestNote = { index: number; note: Note; wanted: number };

/** What Claude writes for one question about a note's topic (see topicQuestionSchema). */
export type ClaudeTopicQuestion = {
  noteIndex: number;
  format: NoteQuestionFormat;
  prompt: string;
  german: string | null;
  sentence: string | null;
  english: string | null;
  answer: string;
  wrongOptions: string[];
  wrongNotes: string[];
  explanation: string;
};

/** Can Claude write questions about this note? It needs a rule to teach from: example sentences, or a body that is more than a conjugation table (tables give their own questions in code). */
export const hasTopicMaterial = (note: Note) =>
  note.examples.some((example) => example.german.trim() !== "") || (note.body.trim() !== "" && parseConjugationTable(note.body) === null);

/** Shares `count` questions out among the notes, one at a time in a shuffled order, so no note takes over the quiz. */
export function planTopicNotes(notes: Note[], count: number, random: Random = Math.random): TopicRequestNote[] {
  const order = shuffle(notes.filter(hasTopicMaterial), random);
  if (order.length === 0 || count <= 0) return [];
  const wanted = order.map(() => 0);
  for (let i = 0; i < count; i++) wanted[i % order.length] += 1;
  return order.flatMap((note, index) => (wanted[index] > 0 ? [{ index, note, wanted: wanted[index] }] : []));
}

const sameText = (a: string, b: string) => normalizeForSearch(a) === normalizeForSearch(b);

/**
 * Turns Claude's questions into quiz questions, keeping only the ones that pass the checks: a known note and format, a
 * non-empty answer, at least two usable wrong options, and for a gap question a new sentence (not one of the note's examples)
 * in which the answer is a whole word that occurs once. Each wrong option keeps Claude's note on why it is wrong.
 */
export function buildTopicQuestions(plan: TopicRequestNote[], written: ClaudeTopicQuestion[], random: Random = Math.random): NoteBlankQuestion[] {
  const noteAt = new Map(plan.map((entry) => [entry.index, entry.note]));
  return written.flatMap((item) => {
    const note = noteAt.get(item.noteIndex);
    const answer = item.answer.trim();
    if (!note || !answer || !item.prompt.trim()) return [];

    const wrong = cleanWrongOptions(item.wrongOptions, answer).slice(0, WRONG_OPTIONS);
    if (wrong.length < 2) return [];
    const optionNotes = optionNotesFor(item.wrongOptions, item.wrongNotes, wrong);

    const isGap = item.format === "gap";
    let sentence = item.prompt.trim();
    if (isGap) {
      const full = (item.sentence ?? "").trim();
      const blanked = blankOut(full, answer);
      // A gap must be a new sentence about the rule, not one the learner has just read in the note.
      if (!blanked || note.examples.some((example) => sameText(example.german, full))) return [];
      sentence = blanked;
    }
    const german = item.german?.trim() || undefined;
    return [
      {
        kind: "note_blank" as const,
        id: "",
        topic: note.topic,
        noteId: note.id,
        noteTitle: note.title,
        sentence,
        hint: isGap ? (item.english ?? "").trim() : "",
        options: shuffle([answer, ...wrong], random),
        answer,
        explanation: explanationOr(item.explanation, isGap ? sentence.replace(BLANK_MARK, answer) : answer),
        optionNotes,
        format: item.format,
        prompt: isGap ? undefined : item.prompt.trim(),
        german: item.format === "meaning" ? german : undefined,
        optionsAre: item.format === "meaning" ? ("en" as const) : ("de" as const),
      },
    ];
  });
}
