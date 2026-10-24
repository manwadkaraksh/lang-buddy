import type { Step } from "./schema";

export type Question = Extract<Step, { type: "quiz" }>["questions"][number];

/** What the learner gave for one question, by kind. */
export type Given =
  | { kind: "choice"; index: number }
  | { kind: "order"; order: number[] }
  | { kind: "typed"; text: string };

/** Typed answers ignore case, extra spaces and a closing ! . or ?; umlauts and ß must be right. */
export function normalizeTyped(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, " ")
    .replace(/[!.?]+$/, "")
    .trim()
    .toLocaleLowerCase("de");
}

export function isCorrect(question: Question, given: Given): boolean {
  // A listen question is a choice question with audio, so it is answered and scored the same way.
  if ((question.kind === "choice" || question.kind === "listen") && given.kind === "choice") return given.index === question.answer;
  if (question.kind === "order" && given.kind === "order") {
    return given.order.length === question.answer.length && given.order.every((value, i) => value === question.answer[i]);
  }
  if (question.kind === "typed" && given.kind === "typed") {
    const typed = normalizeTyped(given.text);
    return typed !== "" && question.accept.some((accepted) => normalizeTyped(accepted) === typed);
  }
  return false;
}

/** The right answer written out, for questions whose options don't already show it (typed and order). */
export function correctAnswerText(question: Question): string | null {
  if (question.kind === "typed") return question.accept[0];
  if (question.kind === "order") {
    // The tokens are lower case so the first word is not given away; the written-out answer starts with a capital.
    const sentence = question.answer.map((index) => question.tokens[index]).join(" ");
    return sentence.charAt(0).toLocaleUpperCase("de") + sentence.slice(1);
  }
  return null;
}
