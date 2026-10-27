
// Explanations for article and plural questions, worked out in code from the word itself (no Claude call). Only rules that hold
// almost without exception are used; for any other noun the explanation says to learn it with its article.

type Article = "der" | "die" | "das";

const GENDER_NAME: Record<Article, string> = { der: "masculine", die: "feminine", das: "neuter" };

/** What an article is for, for the "why not" line of a wrong pick. */
const ARTICLE_MEANING: Record<Article, string> = {
  der: "der goes with masculine nouns",
  die: "die goes with feminine nouns and with every plural",
  das: "das goes with neuter nouns",
};

const DAYS_MONTHS_SEASONS = new Set(
  [
    "montag", "dienstag", "mittwoch", "donnerstag", "freitag", "samstag", "sonntag",
    "januar", "februar", "märz", "april", "mai", "juni", "juli", "august", "september", "oktober", "november", "dezember",
    "frühling", "sommer", "herbst", "winter", "morgen", "vormittag", "mittag", "nachmittag", "abend",
  ],
);

const ENDINGS: { article: Article; endings: string[]; label: (ending: string) => string }[] = [
  { article: "die", endings: ["ung", "heit", "keit", "schaft", "tät", "tion", "sion", "ei", "ik"], label: (e) => `Nouns ending in -${e} are almost always feminine (die).` },
  { article: "das", endings: ["chen", "lein", "ment"], label: (e) => `Nouns ending in -${e} are neuter (das).` },
  { article: "der", endings: ["ling", "ismus"], label: (e) => `Nouns ending in -${e} are masculine (der).` },
];

/**
 * The rule that gives this noun's article, as one sentence, or null when it follows no reliable rule. Days, months, seasons and
 * parts of the day are masculine; some endings fix the article; for any other noun there is nothing to say but "learn it with
 * its article". Only returned when the rule agrees with the article the learner has saved, so a wrong saved article is never "explained".
 */
export function genderRule(lemma: string, article: Article): string | null {
  const word = lemma.trim().toLowerCase();
  if (DAYS_MONTHS_SEASONS.has(word)) {
    return article === "der" ? "Days, months, seasons and parts of the day are all masculine (der)." : null;
  }
  for (const group of ENDINGS) {
    const ending = group.endings.find((candidate) => word.endsWith(candidate) && word.length > candidate.length + 1);
    if (ending && group.article === article) return group.label(ending);
  }
  return null;
}

/** The explanation of an article question: the answer, the rule if there is one, otherwise the advice to learn it with its article. */
export function articleExplanation(lemma: string, article: Article, plural: string | null): string {
  const answer = `It is ${article} ${lemma}${plural ? `, plural: die ${plural}` : ""}.`;
  const rule = genderRule(lemma, article);
  return `${answer} ${rule ?? `There is no ending rule for this one, so learn ${lemma} together with its article: ${article} ${lemma}.`}`;
}

/** Why each wrong article is wrong, by article. */
export function articleOptionNotes(lemma: string, article: Article): Record<string, string> {
  const notes: Record<string, string> = {};
  for (const other of ["der", "die", "das"] as const) {
    if (other === article) continue;
    notes[other] = `${lemma} is ${GENDER_NAME[article]}, and ${ARTICLE_MEANING[other]}.`;
  }
  return notes;
}

export type PluralPattern = "same" | "n" | "en" | "nen" | "e" | "umlaut-e" | "er" | "umlaut-er" | "umlaut" | "s" | "other";

const HAS_UMLAUT = /[äöü]/;
const withoutUmlauts = (text: string) => text.replace(/ä/g, "a").replace(/ö/g, "o").replace(/ü/g, "u");

/** How a plural is formed from its singular. Compared in lower case. */
export function pluralPattern(singular: string, plural: string): PluralPattern {
  const one = singular.trim().toLowerCase();
  const many = plural.trim().toLowerCase();
  if (!one || !many) return "other";
  if (many === one) return "same";
  const suffixes: [string, PluralPattern][] = [["nen", "nen"], ["en", "en"], ["n", "n"], ["er", "er"], ["e", "e"], ["s", "s"]];
  for (const [suffix, pattern] of suffixes) if (many === one + suffix) return pattern;
  // The same stem with an umlaut instead of a plain vowel, with or without an ending.
  if (HAS_UMLAUT.test(many) && !HAS_UMLAUT.test(one)) {
    const plain = withoutUmlauts(many);
    if (plain === one) return "umlaut";
    if (plain === one + "e") return "umlaut-e";
    if (plain === one + "er") return "umlaut-er";
  }
  return "other";
}

const PATTERN_TIP: Record<PluralPattern, string> = {
  same: "This plural looks like the singular. Nouns ending in -er, -el or -en often do not change.",
  n: "This one adds -n. Most feminine nouns that end in -e add -n.",
  en: "This one adds -en. Most feminine nouns add -en.",
  nen: "This one adds -nen. Feminine nouns ending in -in double the n.",
  e: "This one adds -e. Many one-syllable masculine nouns add -e.",
  "umlaut-e": "This one adds -e and puts an umlaut on the vowel. Many one-syllable nouns do this.",
  er: "This one adds -er. Many neuter nouns add -er.",
  "umlaut-er": "This one adds -er and puts an umlaut on the vowel. Neuter nouns that add -er take an umlaut on a, o or u.",
  umlaut: "This one only gains an umlaut. It is the pattern of Bruder and Mutter.",
  s: "This one adds -s. Words that came from other languages often do.",
  other: "This plural follows no regular pattern, so learn it by heart.",
};

/** The explanation of a plural question: the answer and the pattern it follows. */
export function pluralExplanation(articleAndLemma: string, singular: string, plural: string): string {
  return `The plural of ${articleAndLemma} is die ${plural}. ${PATTERN_TIP[pluralPattern(singular, plural)]}`;
}

/**
 * What went wrong in a typed plural, in one sentence, or null when the answer cannot be compared usefully. A missing umlaut, the
 * singular written again, and a different ending each get their own hint.
 */
export function pluralMiss(typed: string, singular: string, plural: string): string | null {
  const given = typed.trim().replace(/^die /i, "").toLowerCase();
  const right = plural.trim().toLowerCase();
  if (!given || given === right) return null;
  if (given === singular.trim().toLowerCase() && given !== right) return "You wrote the singular. This word changes in the plural.";
  if (withoutUmlauts(given) === withoutUmlauts(right) && given !== right) return "The umlaut matters here: the plural has one.";
  if (commonPrefix(given, right) >= Math.max(3, Math.min(given.length, right.length) - 2)) return "The beginning is right. Check the ending.";
  return null;
}

function commonPrefix(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}
