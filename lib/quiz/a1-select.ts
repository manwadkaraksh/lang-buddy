import { shuffle, type Random } from "@/lib/quiz/build-questions";
import { THEME_LABELS, TYPE_LABELS, type A1Theme, type A1Type } from "@/lib/vocabulary/browse";

// Which A1 words a round of the A1 vocabulary quiz asks about (PRD 8.8). Plain code with tests, like the Collection quiz.

/** A learner's progress on one list item (a row of a1_progress). */
export type A1Progress = { itemId: string; due: string; state: number; reps: number; correctStreak: number };

export type A1Round = { kind: "mixed" } | { kind: "type"; type: A1Type } | { kind: "theme"; theme: A1Theme };

export const A1_ROUND_LENGTHS = [10, 20] as const;
export type A1RoundLength = (typeof A1_ROUND_LENGTHS)[number];

/** Known: right at least twice in a row and in long-term review (FSRS state Review). */
export const isKnown = (progress: A1Progress | undefined) => !!progress && progress.correctStreak >= 2 && progress.state === 2;

/** How a mixed round is shared out, out of 10: mostly nouns and verbs. Adjectives count with the other small words. */
const MIXED_SHARE: { types: A1Type[]; share: number }[] = [
  { types: ["noun"], share: 3 },
  { types: ["verb"], share: 3 },
  { types: ["phrase"], share: 2 },
  { types: ["adjective", "other"], share: 2 },
];

type Candidate = { id: string; type: A1Type; theme: A1Theme };

export function inRound(candidate: Candidate, round: A1Round): boolean {
  if (round.kind === "type") return candidate.type === round.type;
  if (round.kind === "theme") return candidate.theme === round.theme;
  return true;
}

/**
 * The order to ask in: words that are due (the longest overdue first), then words missed last time, then new words in
 * list order (the course's words first, then the other Goethe words), then the rest by when they are due.
 */
export function orderForRound(candidates: Candidate[], progress: Map<string, A1Progress>, now: Date): Candidate[] {
  const time = (candidate: Candidate) => new Date(progress.get(candidate.id)!.due).getTime();
  const due: Candidate[] = [];
  const missed: Candidate[] = [];
  const fresh: Candidate[] = [];
  const later: Candidate[] = [];
  for (const candidate of candidates) {
    const row = progress.get(candidate.id);
    if (!row) fresh.push(candidate);
    else if (new Date(row.due) <= now) due.push(candidate);
    else if (row.correctStreak === 0) missed.push(candidate);
    else later.push(candidate);
  }
  const byDue = (a: Candidate, b: Candidate) => time(a) - time(b);
  return [...due.sort(byDue), ...missed.sort(byDue), ...fresh, ...later.sort(byDue)];
}

/** The ids for one round, mixed so types do not come in blocks. A mixed round keeps the shares above when it can. */
export function pickA1Round(
  candidates: Candidate[],
  progress: Map<string, A1Progress>,
  round: A1Round,
  length: number,
  now: Date = new Date(),
  random: Random = Math.random,
): string[] {
  const ordered = orderForRound(
    candidates.filter((candidate) => inRound(candidate, round)),
    progress,
    now,
  );
  const picked: Candidate[] = [];
  if (round.kind === "mixed") {
    for (const { types, share } of MIXED_SHARE) {
      picked.push(...ordered.filter((candidate) => types.includes(candidate.type)).slice(0, Math.round((share * length) / 10)));
    }
  }
  // Fill what the shares could not (or every place, for a round of one type or theme) in order.
  for (const candidate of ordered) {
    if (picked.length >= length) break;
    if (!picked.includes(candidate)) picked.push(candidate);
  }
  return shuffle(picked.slice(0, length), random).map((candidate) => candidate.id);
}

/** The round from what the start screen sends; anything unknown is a mixed round. */
export function parseA1Round(input: { kind?: unknown; value?: unknown }): A1Round {
  if (input.kind === "type" && typeof input.value === "string" && input.value in TYPE_LABELS) return { kind: "type", type: input.value as A1Type };
  if (input.kind === "theme" && typeof input.value === "string" && input.value in THEME_LABELS) return { kind: "theme", theme: input.value as A1Theme };
  return { kind: "mixed" };
}
