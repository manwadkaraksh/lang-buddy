// The ae/oe/ue/ss rule: a learner without an umlaut key writes ä as ae, ö as oe, ü as ue and ß as ss (Lesson 0 teaches this), and the
// app treats those spellings as correct stand-ins (PRD 8.5). Real words that merely contain these letters (Steuer, neue, Wasser) are
// never rewritten: other spellings are only offered when they exist as real entries.

const STAND_INS: [plain: string, umlaut: string][] = [
  ["ae", "ä"],
  ["oe", "ö"],
  ["ue", "ü"],
  ["ss", "ß"],
];

/** How many ae/oe/ue/ss spots of one word are tried both ways (2 to the power of this, minus one, is the most other spellings). */
const MAX_SPOTS = 4;

const UMLAUT_LETTERS = /[äöüßÄÖÜẞ]/;

/** True when the text has a real umlaut or ß in it. */
export function hasUmlautLetter(text: string): boolean {
  return UMLAUT_LETTERS.test(text);
}

/** True when the text has an ae, oe, ue or ss in it, so it might be written with stand-ins. */
export function mayUseStandIns(text: string): boolean {
  return /ae|oe|ue|ss/i.test(text);
}

/** Lowercase, with ä ö ü ß written as ae oe ue ss: "Bücher" and "Buecher" both become "buecher". Nothing else changes ("Bar" stays apart from "Bär"). */
export function foldUmlauts(text: string): string {
  return text
    .toLocaleLowerCase("de")
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss");
}

/**
 * The other lowercase spellings a typed word could stand for: every ae, oe, ue and ss may be an ä, ö, ü or ß. "fuesse" gives
 * "füsse", "fueße" and "füße". The word itself is not in the list. At most the first four spots are tried, so the list never passes 15.
 */
export function alternativeSpellings(word: string): string[] {
  const lower = word.trim().toLocaleLowerCase("de");
  const spots: { at: number; umlaut: string }[] = [];
  for (let i = 0; i < lower.length - 1 && spots.length < MAX_SPOTS; i += 1) {
    const stand = STAND_INS.find(([plain]) => lower.startsWith(plain, i));
    if (stand) {
      spots.push({ at: i, umlaut: stand[1] });
      i += 1; // the two letters are used up
    }
  }
  const spellings = new Set<string>();
  for (let mask = 1; mask < 2 ** spots.length; mask += 1) {
    let spelled = "";
    let from = 0;
    spots.forEach((spot, index) => {
      spelled += lower.slice(from, spot.at);
      spelled += mask & (1 << index) ? spot.umlaut : lower.slice(spot.at, spot.at + 2);
      from = spot.at + 2;
    });
    spelled += lower.slice(from);
    spellings.add(spelled);
  }
  spellings.delete(lower);
  return [...spellings];
}

/** Two spellings of the same letters, one with stand-ins and one without (Masse and Maße), for telling the learner both exist. */
export function areStandInPair(a: string, b: string): boolean {
  return a !== b && foldUmlauts(a) === foldUmlauts(b);
}

/**
 * The correctly spelled answer, when a typed answer was right only because it used stand-ins ("Buecher" for Bücher), otherwise null.
 * The typed text must have no umlaut itself, so a typed "schön" for an accepted "schoen" gives no note.
 */
export function standInNote(typed: string, accepted: string[]): string | null {
  if (hasUmlautLetter(typed)) return null;
  const folded = foldUmlauts(typed.trim());
  const match = accepted.find((answer) => hasUmlautLetter(answer) && foldUmlauts(answer.trim()) === folded);
  return match ?? null;
}

/**
 * What to tell the learner about the spelling of a dictionary result, so the app never silently corrects them: both spellings of a
 * pair of words are shown (Masse and Maße), or the typed stand-in was read as a real word (Muenchen: München). Null when nothing needs saying.
 */
export type SpellingCaption = { kind: "both"; lemmas: [string, string] } | { kind: "stand-in"; lemma: string };

export function spellingCaption(typed: string, lemmas: string[]): SpellingCaption | null {
  const unique = [...new Set(lemmas)];
  for (let i = 0; i < unique.length; i += 1) {
    for (let j = i + 1; j < unique.length; j += 1) {
      if (areStandInPair(unique[i].toLocaleLowerCase("de"), unique[j].toLocaleLowerCase("de"))) return { kind: "both", lemmas: [unique[i], unique[j]] };
    }
  }
  if (unique.length === 1 && areStandInPair(typed.trim().toLocaleLowerCase("de"), unique[0].toLocaleLowerCase("de"))) {
    return { kind: "stand-in", lemma: unique[0] };
  }
  return null;
}
