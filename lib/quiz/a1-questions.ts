import type { NoteTopic } from "@/lib/notes/config";
import type { VocabularyEntry, VocabularyGap, VocabularyItem } from "@/lib/content/vocabulary-schema";
import { shuffle, type Random } from "@/lib/quiz/build-questions";
import { articleExplanation, articleOptionNotes, pluralExplanation } from "@/lib/quiz/explain-noun";
import { pronounOf, pronounQuestion, type PronounCase } from "@/lib/quiz/a1-pronouns";
import type { A1About, A1Format, QuizQuestion } from "@/lib/quiz/types";
import type { A1Type } from "@/lib/vocabulary/browse";

// The A1 vocabulary quiz's questions (PRD 8.8), built in code from the A1 word list. The right answer always comes from
// the list (the lesson wins on article, plural and meaning), the pronoun table, or a gap question checked when it was made.

/** One list item with what its questions are built from. */
export type A1Source = { item: VocabularyItem; entry: VocabularyEntry | null; gap: VocabularyGap | null; type: A1Type };

export type { A1Format };

/** The order formats are tried in when several have been used equally often: the most useful for each type first. */
const PREFERRED: Record<A1Type, A1Format[]> = {
  noun: ["article", "gap", "meaning", "translate", "plural"],
  verb: ["gap", "verb_form", "meaning", "translate"],
  adjective: ["gap", "meaning", "translate"],
  other: ["pronoun", "gap", "meaning", "translate"],
  phrase: ["situation", "meaning"],
};

// Small words that two different meanings often share ("see you soon", "thank you"), so they never count as a clash.
const STOP_WORDS = new Set([
  ...["to", "a", "an", "the", "of", "be", "one", "someone", "something", "for", "and", "or", "in", "on", "at", "with", "man", "woman"],
  ...["you", "your", "it", "its", "is", "are", "am", "me", "my", "we", "our", "they", "them", "he", "she", "his", "her", "this", "that", "not"],
]);

/** The meaningful English words of a meaning ("to look for" → look), to keep two options from meaning the same. */
function meaningWords(english: string): Set<string> {
  return new Set(
    english
      .toLowerCase()
      .replace(/\([^)]*\)/g, " ")
      .split(/[^a-z]+/)
      .filter((word) => word.length >= 3 && !STOP_WORDS.has(word)),
  );
}

/** True when two items could be taken for the same answer: the same German, or meanings that share a word. */
function clashes(a: VocabularyItem, b: VocabularyItem): boolean {
  if (a.de.toLowerCase() === b.de.toLowerCase()) return true;
  const words = meaningWords(a.en);
  return [...meaningWords(b.en)].some((word) => words.has(word)) || a.en.toLowerCase() === b.en.toLowerCase();
}

/** Three other items of the same type for wrong options, the same theme first, none that clash with the answer or each other. */
export function distractors(source: A1Source, pool: A1Source[], random: Random): A1Source[] {
  const candidates = pool.filter((other) => other.type === source.type && other.item.id !== source.item.id && !clashes(source.item, other.item));
  const sameTheme = shuffle(
    candidates.filter((other) => other.item.theme === source.item.theme),
    random,
  );
  const rest = shuffle(
    candidates.filter((other) => other.item.theme !== source.item.theme),
    random,
  );
  const chosen: A1Source[] = [];
  for (const other of [...sameTheme, ...rest]) {
    if (chosen.length === 3) break;
    if (chosen.every((picked) => !clashes(picked.item, other.item))) chosen.push(other);
  }
  return chosen;
}

const hasPlural = (item: VocabularyItem) => !!item.plural && item.plural.trim() !== "-";

/** The present er/sie/es form from the word's forms grid. */
const presentForm = (entry: VocabularyEntry | null) => entry?.inflections.find((cell) => cell.label === "Present")?.value ?? null;

/** Other forms of the verb that are wrong for er/sie/es: the infinitive and its other listed forms. */
function otherVerbForms(entry: VocabularyEntry, answer: string): string[] {
  const forms = [entry.lemma, ...entry.forms].map((form) => form.trim()).filter(Boolean);
  return [...new Set(forms)].filter((form) => form.toLowerCase() !== answer.toLowerCase());
}

/** The formats a list item can be asked in. */
export function a1Formats(source: A1Source): A1Format[] {
  const { item, entry, gap, type } = source;
  const formats = new Set<A1Format>(["meaning"]);
  if (type === "phrase") {
    if (item.phrase) formats.add("situation");
    return PREFERRED.phrase.filter((format) => formats.has(format));
  }
  formats.add("translate");
  if (gap) formats.add("gap");
  // A singular noun with its plural; a word used in the plural (die Schuhe) or for both genders has no article question.
  if (type === "noun" && item.article && hasPlural(item)) formats.add("article").add("plural");
  if (type === "verb" && entry) {
    const present = presentForm(entry);
    if (present && otherVerbForms(entry, present).length >= 3) formats.add("verb_form");
  }
  if (pronounOf(entry?.lemma ?? item.de)) formats.add("pronoun");
  return PREFERRED[type].filter((format) => formats.has(format));
}

function aboutOf({ item, entry }: A1Source, format: A1Format): A1About {
  const sense = entry?.senses[0];
  return {
    itemId: item.id,
    format,
    german: item.de,
    article: item.article ?? null,
    english: item.en,
    example: item.phrase ? { german: item.phrase.german, english: item.phrase.english } : sense ? { german: sense.german, english: sense.english } : null,
    lemma: entry?.lemma ?? null,
  };
}

/** The topic an answer is saved under: the grammar point for article, plural and pronoun questions, else the word type. */
export function topicOfFormat(source: A1Source, format: A1Format): NoteTopic {
  if (format === "article") return "Articles";
  if (format === "plural") return "Plurals";
  if (format === "pronoun") return "Pronouns";
  if (source.type === "verb") return "Verbs";
  if (source.type === "phrase") return "Phrases";
  return "Other";
}

const quoted = (text: string) => `“${text}”`;
const lowerFirst = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** One question about one item in one format, or null when it cannot be built (too few wrong options). */
export function buildA1Question(id: string, source: A1Source, format: A1Format, pool: A1Source[], random: Random): QuizQuestion | null {
  const { item, entry, gap } = source;
  const base = { id, topic: topicOfFormat(source, format), a1: aboutOf(source, format) };
  const face = { ...base, wordId: item.id, lemma: item.de, article: item.article ?? null, english: item.en };

  switch (format) {
    case "article": {
      const article = item.article!;
      return {
        ...face,
        kind: "article",
        article,
        options: ["der", "die", "das"],
        answer: article,
        explanation: articleExplanation(item.de, article, item.plural ?? null),
        optionNotes: articleOptionNotes(item.de, article),
      };
    }
    case "plural": {
      const plural = item.plural!.trim();
      return { ...face, kind: "plural", article: item.article!, answer: plural, explanation: pluralExplanation(`${item.article} ${item.de}`, item.de, plural) };
    }
    case "meaning": {
      const wrong = distractors(source, pool, random);
      if (wrong.length < 3) return null;
      return {
        ...face,
        kind: "meaning",
        options: shuffle([item.en, ...wrong.map((other) => other.item.en)], random),
        answer: item.en,
        explanation: `${quoted(item.de)} means ${quoted(item.en)}.`,
        optionNotes: Object.fromEntries(wrong.map((other) => [other.item.en, `${quoted(other.item.en)} is ${other.item.article ? `${other.item.article} ` : ""}${other.item.de} in German.`])),
      };
    }
    case "translate": {
      const wrong = distractors(source, pool, random);
      if (wrong.length < 3) return null;
      return {
        ...base,
        kind: "a1_choice",
        wordId: item.id,
        label: "In German",
        prompt: `Which word means ${quoted(item.en)}?`,
        options: shuffle([item.de, ...wrong.map((other) => other.item.de)], random),
        answer: item.de,
        optionsAre: "de",
        explanation: `${quoted(item.en)} is ${item.article ? `${item.article} ` : ""}${item.de} in German.`,
        optionNotes: Object.fromEntries(wrong.map((other) => [other.item.de, `${other.item.de} means ${quoted(other.item.en)}.`])),
      };
    }
    case "verb_form": {
      const answer = presentForm(entry)!;
      const wrong = shuffle(otherVerbForms(entry!, answer), random).slice(0, 3);
      const lemma = entry!.lemma;
      return {
        ...base,
        kind: "a1_choice",
        wordId: item.id,
        label: "Verb form",
        prompt: `Which is the present form of ${lemma} for er, sie and es?`,
        hint: `${lemma}: ${item.en}`,
        options: shuffle([answer, ...wrong], random),
        answer,
        optionsAre: "de",
        explanation: `With er, sie and es, ${lemma} is ${answer} in the present: er ${answer}.`,
        optionNotes: Object.fromEntries(
          wrong.map((form) => [form, form.toLowerCase() === lemma.toLowerCase() ? `${form} is the infinitive, the form in the dictionary.` : `${form} is another form of ${lemma}, not the one for er, sie and es.`]),
        ),
      };
    }
    case "pronoun": {
      const found = pronounOf(entry?.lemma ?? item.de)!;
      // "es" in the dative ("Ich helfe ihm", for a thing) is not something an A1 learner says.
      const asked: PronounCase = found.case ?? (found.person.subject === "es" || random() < 0.5 ? "accusative" : "dative");
      const question = pronounQuestion(found.person, asked, random);
      return {
        ...base,
        kind: "a1_choice",
        wordId: item.id,
        label: "Pronoun",
        prompt: "",
        sentence: question.sentence,
        hint: question.english,
        options: shuffle([question.answer, ...question.wrong], random),
        answer: question.answer,
        optionsAre: "de",
        explanation: question.explanation,
        optionNotes: question.optionNotes,
      };
    }
    case "situation": {
      const wrong = distractors(source, pool, random);
      if (wrong.length < 3 || !item.phrase) return null;
      return {
        ...base,
        kind: "a1_choice",
        wordId: item.id,
        label: "What do you say?",
        prompt: `What do you say ${lowerFirst(item.phrase.use).replace(/[.!?]$/, "")}?`,
        options: shuffle([item.de, ...wrong.map((other) => other.item.de)], random),
        answer: item.de,
        optionsAre: "de",
        explanation: `You say ${quoted(item.de)} ${lowerFirst(item.phrase.use).replace(/[.!?]$/, "")}. It means ${quoted(item.en)}.`,
        optionNotes: Object.fromEntries(wrong.map((other) => [other.item.de, `${quoted(other.item.de)} means ${quoted(other.item.en)}.`])),
      };
    }
    case "gap": {
      if (!gap) return null;
      return {
        ...base,
        kind: "a1_choice",
        wordId: item.id,
        label: "Fill the gap",
        prompt: "",
        sentence: gap.sentence,
        hint: gap.english,
        options: shuffle([gap.answer, ...gap.wrong.map((wrong) => wrong.option)], random),
        answer: gap.answer,
        optionsAre: "de",
        explanation: gap.explanation,
        optionNotes: Object.fromEntries(gap.wrong.map((wrong) => [wrong.option, wrong.whyNot])),
      };
    }
  }
}

/**
 * The questions for a chosen set of items, in that order. Each item is asked in the format used least so far in this
 * quiz among those it can have, so a round mixes formats; one that cannot be built falls back to its meaning.
 */
export function buildA1Quiz(chosen: A1Source[], pool: A1Source[], random: Random = Math.random): QuizQuestion[] {
  const used = new Map<A1Format, number>();
  const questions: QuizQuestion[] = [];
  chosen.forEach((source, index) => {
    const formats = a1Formats(source);
    const ranked = [...formats].sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0));
    for (const format of [...ranked, "meaning" as const]) {
      const question = buildA1Question(`a1-${index}`, source, format, pool, random);
      if (question) {
        used.set(format, (used.get(format) ?? 0) + 1);
        questions.push(question);
        return;
      }
    }
  });
  return questions;
}
