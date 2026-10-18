// Translator limits in one place.

/** Longest text (in characters) the translator accepts. */
export const MAX_TRANSLATE_CHARS = 500;
/** Translations one learner can ask for per hour. */
export const TRANSLATIONS_PER_HOUR = 30;
/** Most words shown under "Words in this sentence". */
export const MAX_TRANSLATED_WORDS = 6;
/** Longest grammar hint we show; a longer one is dropped rather than cut. */
export const MAX_HINT_CHARS = 240;

export const DIRECTIONS = ["de-en", "en-de"] as const;
export type Direction = (typeof DIRECTIONS)[number];

/** German to English first: the most common need is understanding a German sentence. */
export const DEFAULT_DIRECTION: Direction = "de-en";

export const DIRECTION_LABELS: Record<Direction, { from: string; to: string }> = {
  "de-en": { from: "German", to: "English" },
  "en-de": { from: "English", to: "German" },
};

export function parseDirection(value: unknown): Direction {
  return DIRECTIONS.find((direction) => direction === value) ?? DEFAULT_DIRECTION;
}
