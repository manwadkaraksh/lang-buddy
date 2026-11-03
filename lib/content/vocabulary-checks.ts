// Checks on the A1 word list that code can make. A failed check never changes the data: it goes to the review file.

/** True when the example sentence contains the word it is meant to show in bold. A separable verb may be split ("stehe ... auf"). */
export function exampleShowsWord(german: string, focus: string | null): boolean {
  if (!focus) return false;
  const words = german.toLowerCase().split(/[^\p{L}-]+/u);
  return focus
    .toLowerCase()
    .split(/\s+/)
    .filter((part) => /\p{L}/u.test(part))
    .every((part) => words.includes(part));
}

const lower = (text: string) => text.trim().toLowerCase();

/**
 * Whether a gap's answer is a form of the word: a listed form, a word of a forms-grid value ("steht" from "steht auf"),
 * the base form or plural with an ending (schön → schönen, Kinder → Kindern), or another ending on a known verb form's
 * stem (ziehe from "zieht sich an").
 */
export function isFormOf(answer: string, word: { lemma: string; plural: string | null; forms: string[]; inflections: { value: string }[] }): boolean {
  const target = lower(answer);
  const known = new Set(
    [word.lemma, word.plural ?? "", ...word.forms, ...word.inflections.flatMap((cell) => cell.value.split(/\s+/))].map(lower).filter(Boolean),
  );
  if (known.has(target)) return true;
  const withEnding = (base: string) => base.length >= 3 && target.startsWith(base) && target.length - base.length <= 3;
  return (
    [word.lemma, word.plural ?? ""].map(lower).some((base) => withEnding(base.replace(/e$/, ""))) ||
    [...known].some((form) => form.length >= 4 && withEnding(form.replace(/(st|t|e)$/, "")))
  );
}

/** Problems with one fill-the-gap question, in plain words. Empty when it can be used. */
export function checkGap(
  gap: { sentence: string; answer: string; wrong: { option: string; whyNot: string }[] },
  word: { lemma: string; plural: string | null; forms: string[]; inflections: { value: string }[]; senses: { german: string }[] },
): string[] {
  const problems: string[] = [];
  const gaps = gap.sentence.split("___").length - 1;
  if (gaps !== 1) problems.push(`the sentence has ${gaps} gaps`);
  if (!isFormOf(gap.answer, word)) problems.push(`"${gap.answer}" is not a form of ${word.lemma}`);

  const options = gap.wrong.map((wrong) => lower(wrong.option));
  if (gap.wrong.length !== 3) problems.push(`${gap.wrong.length} wrong options instead of 3`);
  if (new Set(options).size !== options.length) problems.push("two wrong options are the same");
  if (options.includes(lower(gap.answer))) problems.push("a wrong option is the answer");
  const formLike = gap.wrong.filter((wrong) => isFormOf(wrong.option, word)).map((wrong) => wrong.option);
  if (formLike.length) problems.push(`wrong options that are forms of the word: ${formLike.join(", ")}`);
  if (gap.wrong.some((wrong) => !wrong.whyNot.trim())) problems.push("a wrong option has no reason");

  const filled = lower(gap.sentence.replace("___", gap.answer));
  if (word.senses.some((sense) => lower(sense.german) === filled)) problems.push("the sentence is the card's own example");
  return problems;
}
