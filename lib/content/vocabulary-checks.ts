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
