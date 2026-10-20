/**
 * Is the typed plural right? Capital letters, spaces around it and a leading "die" are forgiven
 * ("die Bücher" and "bücher" both match Bücher), but umlauts and ß must be right: that is the lesson.
 */
export function isPluralCorrect(typed: string, answer: string): boolean {
  const clean = (text: string) =>
    text
      .trim()
      .replace(/\s+/g, " ")
      .replace(/^die /i, "")
      .toLocaleLowerCase("de");
  const given = clean(typed);
  return given.length > 0 && given === clean(answer);
}
