// The A1 personal pronouns for the A1 quiz's pronoun questions (PRD 8.8). A fixed table, checked by tests, so the right
// answer never depends on a model. sie, ihr, Ihnen and Sie have several meanings, so they are asked about as words
// (their meaning) instead.

export type PronounCase = "accusative" | "dative";

type Person = { subject: string; accusative: string; dative: string; english: string };

export const PERSONS: Person[] = [
  { subject: "ich", accusative: "mich", dative: "mir", english: "me" },
  { subject: "du", accusative: "dich", dative: "dir", english: "you (one friend)" },
  { subject: "er", accusative: "ihn", dative: "ihm", english: "him" },
  { subject: "es", accusative: "es", dative: "ihm", english: "it" },
  { subject: "wir", accusative: "uns", dative: "uns", english: "us" },
];

/** The sentence each case is asked in: sehen takes the accusative, helfen the dative. */
export const PRONOUN_FRAMES: Record<PronounCase, { sentence: string; english: (who: string) => string; verb: string }> = {
  accusative: { sentence: "Ich sehe ___ jeden Tag.", english: (who) => `I see ${who} every day.`, verb: "sehen" },
  dative: { sentence: "Ich helfe ___ gern.", english: (who) => `I like helping ${who}.`, verb: "helfen" },
};

/** Which person and case a list word is, or null when it is not one of the unambiguous pronouns above. */
export function pronounOf(word: string): { person: Person; case: PronounCase | null } | null {
  const target = word.trim().toLowerCase();
  for (const person of PERSONS) {
    // uns is both: either case gives the same answer.
    if (target === person.subject || (target === person.accusative && target === person.dative)) return { person, case: null };
    if (target === person.accusative && target !== person.dative) return { person, case: "accusative" };
    if (target === person.dative && target !== person.accusative) return { person, case: "dative" };
  }
  return null;
}

/**
 * One pronoun question for a person: the right form in the case's sentence and three wrong ones (the subject form,
 * the other case, and the same case of another person), each with why it is wrong. Never two options that are the same word.
 */
export function pronounQuestion(person: Person, asked: PronounCase, random: () => number) {
  const answer = person[asked];
  const other: PronounCase = asked === "accusative" ? "dative" : "accusative";
  const notes = new Map<string, string>();
  notes.set(person.subject, `${person.subject} is the subject form: it does the action, as in "${capital(person.subject)} kommt."`);
  notes.set(person[other], `${person[other]} is the ${other} form, used after verbs like ${PRONOUN_FRAMES[other].verb}.`);
  const others = PERSONS.filter((candidate) => candidate !== person && candidate[asked] !== answer);
  const stranger = others[Math.floor(random() * others.length)];
  notes.set(stranger[asked], `${stranger[asked]} means ${stranger.english}, not ${person.english}.`);
  notes.delete(answer);

  // Two of the forms can be the same word (uns, uns); fill up from other persons so there are always three.
  for (const candidate of others) {
    if (notes.size >= 3) break;
    if (!notes.has(candidate[asked]) && candidate[asked] !== answer) notes.set(candidate[asked], `${candidate[asked]} means ${candidate.english}, not ${person.english}.`);
  }
  const wrong = [...notes.keys()].slice(0, 3);
  return {
    sentence: PRONOUN_FRAMES[asked].sentence,
    english: PRONOUN_FRAMES[asked].english(person.english),
    answer,
    wrong,
    optionNotes: Object.fromEntries(wrong.map((option) => [option, notes.get(option)!])),
    explanation: `${PRONOUN_FRAMES[asked].verb} takes the ${asked}, and the ${asked} of ${person.subject} is ${answer}.`,
  };
}

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
