import { foldUmlauts, standInNote } from "@/lib/words/umlaut-spellings";
import type { Step } from "./schema";

export type Question = Extract<Step, { type: "quiz" }>["questions"][number];

/** What the learner gave for one question, by kind. */
export type Given =
  | { kind: "choice"; index: number }
  | { kind: "order"; order: number[] }
  | { kind: "typed"; text: string };

/**
 * Typed answers ignore case, extra spaces, commas and a closing ! . or ?. ä ö ü ß may be written ae oe ue ss (PRD 8.5), but an umlaut word
 * written with neither ("Bucher") is wrong: isCorrect compares the folded forms, and this function only cleans.
 */
export function normalizeTyped(text: string): string {
  return text
    .trim()
    .replace(/\s*,\s*/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[!.?]+$/, "")
    .trim()
    .toLocaleLowerCase("de");
}

function sameTyped(accepted: string, typed: string): boolean {
  return accepted === typed || foldUmlauts(accepted) === foldUmlauts(typed);
}

/** The properly spelled answer when a typed answer was right only because it used ae/oe/ue/ss ("Buecher" for Bücher), otherwise null. */
export function typedSpellingNote(question: Question, given: Given): string | null {
  if (question.kind !== "typed" || given.kind !== "typed" || !isCorrect(question, given)) return null;
  return standInNote(normalizeTyped(given.text), question.accept);
}

export function isCorrect(question: Question, given: Given): boolean {
  // A listen question is a choice question with audio, so it is answered and scored the same way.
  if ((question.kind === "choice" || question.kind === "listen") && given.kind === "choice") return given.index === question.answer;
  if (question.kind === "order" && given.kind === "order") {
    return given.order.length === question.answer.length && given.order.every((value, i) => value === question.answer[i]);
  }
  if (question.kind === "typed" && given.kind === "typed") {
    const typed = normalizeTyped(given.text);
    return typed !== "" && question.accept.some((accepted) => sameTyped(normalizeTyped(accepted), typed));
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
