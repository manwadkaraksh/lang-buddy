/** A piece of a grammar hint: plain text or the part to notice (written between ** marks). */
export type HintPart = { text: string; isBold: boolean };

/**
 * Splits a hint such as "weil sends the verb to the end: ... weil das Wetter so schön **ist**." into plain and bold
 * parts. Only the text is ever shown, as text, so nothing in a hint can become HTML.
 */
export function splitHint(hint: string): HintPart[] {
  return hint
    .split("**")
    .map((text, index) => ({ text, isBold: index % 2 === 1 }))
    .filter((part) => part.text !== "");
}
