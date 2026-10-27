import { NOTE_TOPICS, type NoteTopic } from "@/lib/notes/config";
import { MAX_EXPLANATION_CHARS, MAX_OPTION_NOTE_CHARS, WRONG_OPTIONS, type WordQuestionType } from "@/lib/quiz/config";
import { BLANK_MARK, type QuizQuestion } from "@/lib/quiz/types";
import { articleExplanation, articleOptionNotes, pluralExplanation } from "@/lib/quiz/explain-noun";
import { normalizeForSearch } from "@/lib/words/list";
import type { SavedWord } from "@/lib/words/snapshot";

/** A random number in [0, 1). A parameter everywhere, so tests can make the result predictable. */
export type Random = () => number;

export type PlannedQuestion = { word: SavedWord; kind: WordQuestionType };

/** What Claude writes for one meaning or blank question. `id` is the position in the plan. */
export type ClaudeQuestion = {
  id: number;
  /** Blank only: the German sentence with one "___". */
  sentence: string | null;
  /** Blank only: the form of the word that fills the gap. */
  answer: string | null;
  wrongOptions: string[];
  /** One sentence for each wrong option, in order, saying why it is wrong. */
  wrongNotes?: string[];
  explanation: string;
  topic: NoteTopic | null;
};

const hasPlural = (word: SavedWord) => Boolean(word.plural && word.plural.trim() && word.plural.trim() !== "-");

/** The kinds of question a word can have. Meaning and blank fit every word; article and plural need a noun. */
export function eligibleKinds(word: SavedWord): WordQuestionType[] {
  const kinds: WordQuestionType[] = ["meaning", "blank"];
  if (word.article) kinds.push("article");
  if (word.article && hasPlural(word)) kinds.push("plural");
  return kinds;
}

export function shuffle<T>(items: T[], random: Random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Gives each word one question kind, always the kind used least so far, so a quiz mixes the four kinds
 * as far as the words allow. The order of the questions is shuffled.
 */
export function planQuestions(words: SavedWord[], random: Random = Math.random): PlannedQuestion[] {
  const used: Record<WordQuestionType, number> = { meaning: 0, article: 0, blank: 0, plural: 0 };
  const plan = words.map((word) => {
    const kinds = shuffle(eligibleKinds(word), random).sort((a, b) => used[a] - used[b]);
    used[kinds[0]] += 1;
    return { word, kind: kinds[0] };
  });
  return shuffle(plan, random);
}

const displayWord = (word: SavedWord) => (word.article ? `${word.article} ${word.lemma}` : word.lemma);

const clip = (text: string) => text.trim();

/** Wrong English meanings taken from the learner's other words: the no-AI source of wrong options. */
function otherMeanings(word: SavedWord, pool: SavedWord[], taken: string[]): string[] {
  const seen = new Set([word.english, ...taken].map(normalizeForSearch));
  const result: string[] = [];
  for (const other of pool) {
    const key = normalizeForSearch(other.english);
    if (other.id === word.id || seen.has(key)) continue;
    seen.add(key);
    result.push(other.english);
  }
  return result;
}

/** Wrong options from Claude: trimmed, no empty ones, no duplicates, and none equal to the right answer. */
export function cleanWrongOptions(options: string[], answer: string): string[] {
  const seen = new Set([normalizeForSearch(answer)]);
  const result: string[] = [];
  for (const option of options) {
    const text = clip(option);
    const key = normalizeForSearch(text);
    if (!text || seen.has(key)) continue;
    seen.add(key);
    result.push(text);
  }
  return result;
}

/** Claude's notes on why each wrong option is wrong, kept by option text, and only for options that are actually shown. */
export function optionNotesFor(wrongOptions: string[], wrongNotes: string[] | undefined, shown: string[]): Record<string, string> | undefined {
  const notes: Record<string, string> = {};
  wrongOptions.forEach((option, index) => {
    const text = (wrongNotes?.[index] ?? "").trim();
    const key = option.trim();
    if (text && text.length <= MAX_OPTION_NOTE_CHARS && shown.includes(key)) notes[key] = text;
  });
  return Object.keys(notes).length > 0 ? notes : undefined;
}

export function explanationOr(text: string | undefined, fallback: string): string {
  const clean = (text ?? "").trim();
  return clean && clean.length <= MAX_EXPLANATION_CHARS ? clean : fallback;
}

function topicOr(topic: NoteTopic | null | undefined): NoteTopic {
  return topic && NOTE_TOPICS.includes(topic) ? topic : "Other";
}

const faceOf = (word: SavedWord) => ({
  wordId: word.id,
  lemma: word.lemma,
  article: word.article,
  english: word.english,
});

/** A multiple-choice meaning question. Claude's wrong options are used first; the learner's other words top them up. */
function meaningQuestion(
  id: string,
  word: SavedWord,
  pool: SavedWord[],
  claude: ClaudeQuestion | undefined,
  random: Random,
): QuizQuestion {
  const wrong = cleanWrongOptions(claude?.wrongOptions ?? [], word.english).slice(0, WRONG_OPTIONS);
  for (const meaning of shuffle(otherMeanings(word, pool, wrong), random)) {
    if (wrong.length >= WRONG_OPTIONS) break;
    wrong.push(meaning);
  }
  return {
    ...faceOf(word),
    kind: "meaning",
    id,
    topic: "Other",
    options: shuffle([word.english, ...wrong], random),
    answer: word.english,
    explanation: explanationOr(claude?.explanation, `${displayWord(word)} means "${word.english}".`),
    optionNotes: optionNotesFor(claude?.wrongOptions ?? [], claude?.wrongNotes, wrong),
  };
}

/** The spellings that count as the word, lowercase: base form, plural, the dictionary's forms. */
function acceptedForms(word: SavedWord): Set<string> {
  return new Set([word.lemma, word.german, word.plural ?? "", ...word.forms].map((form) => form.trim().toLowerCase()));
}

/** A fill-in-the-blank question from Claude's sentence, or null when it does not pass the checks. */
function blankQuestion(id: string, word: SavedWord, claude: ClaudeQuestion | undefined, random: Random): QuizQuestion | null {
  if (!claude?.sentence || !claude.answer) return null;
  const sentence = claude.sentence.trim();
  const answer = claude.answer.trim();
  if (sentence.split(BLANK_MARK).length !== 2) return null;
  // The right answer must be a real form of this word, so Claude can never make up what counts as right.
  if (!acceptedForms(word).has(answer.toLowerCase())) return null;
  const wrong = cleanWrongOptions(claude.wrongOptions, answer).slice(0, WRONG_OPTIONS);
  if (wrong.length < 2) return null;
  return {
    ...faceOf(word),
    kind: "blank",
    id,
    topic: topicOr(claude.topic),
    sentence,
    options: shuffle([answer, ...wrong], random),
    answer,
    explanation: explanationOr(claude.explanation, `${sentence.replace(BLANK_MARK, answer)}`),
    optionNotes: optionNotesFor(claude.wrongOptions, claude.wrongNotes, wrong),
  };
}

function articleQuestion(id: string, word: SavedWord): QuizQuestion {
  const article = word.article as "der" | "die" | "das";
  return {
    ...faceOf(word),
    kind: "article",
    id,
    topic: "Articles",
    article,
    options: ["der", "die", "das"],
    answer: article,
    explanation: articleExplanation(word.lemma, article, hasPlural(word) ? (word.plural ?? "").trim() : null),
    optionNotes: articleOptionNotes(word.lemma, article),
  };
}

function pluralQuestion(id: string, word: SavedWord): QuizQuestion {
  const plural = (word.plural ?? "").trim();
  return {
    ...faceOf(word),
    kind: "plural",
    id,
    topic: "Plurals",
    article: word.article as "der" | "die" | "das",
    answer: plural,
    explanation: pluralExplanation(displayWord(word), word.lemma, plural),
  };
}

/**
 * Turns the plan into questions. The right answer always comes from the learner's own word, never from Claude.
 * What Claude wrote (`claude`, matched by position in the plan) only adds wrong options, explanations and
 * blank sentences, and each piece is checked; anything that fails, or no Claude answer at all, falls back to a
 * question built from the learner's other words, so a quiz never fails because the AI did.
 */
export function buildQuestions(
  plan: PlannedQuestion[],
  pool: SavedWord[],
  claude: ClaudeQuestion[] | null,
  random: Random = Math.random,
): QuizQuestion[] {
  const byId = new Map((claude ?? []).map((question) => [question.id, question]));
  return plan.map(({ word, kind }, index) => {
    const id = `q${index + 1}`;
    const written = byId.get(index);
    if (kind === "article") return articleQuestion(id, word);
    if (kind === "plural") return pluralQuestion(id, word);
    if (kind === "blank") {
      const blank = blankQuestion(id, word, written, random);
      if (blank) return blank;
      return meaningQuestion(id, word, pool, undefined, random);
    }
    return meaningQuestion(id, word, pool, written, random);
  });
}
