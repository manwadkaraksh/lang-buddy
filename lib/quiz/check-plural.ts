import { foldUmlauts, standInNote } from "@/lib/words/umlaut-spellings";

/**
 * Is the typed plural right? Capital letters, spaces around it and a leading "die" are forgiven ("die Bücher" and "bücher" both
 * match Bücher), and so are the stand-ins for ä ö ü ß ("Buecher"): what the lesson teaches is the umlaut, and ae/oe/ue/ss is how
 * you write it without the key (PRD 8.5). A plural with no umlaut and no stand-in ("Bucher") is still wrong.
 */
export function isPluralCorrect(typed: string, answer: string): boolean {
  const given = cleanPlural(typed);
  return given.length > 0 && (given === cleanPlural(answer) || foldUmlauts(given) === foldUmlauts(cleanPlural(answer)));
}

function cleanPlural(text: string): string {
  return text.trim().replace(/\s+/g, " ").replace(/^die /i, "").toLocaleLowerCase("de");
}

/** The properly spelled plural when a right answer was typed with stand-ins ("Buecher"), otherwise null. */
export function pluralSpellingNote(typed: string, answer: string): string | null {
  return standInNote(cleanPlural(typed), [cleanPlural(answer)]) === null ? null : answer;
}
