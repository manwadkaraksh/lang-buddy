// Word lookup limits in one place. Cache hits are free; only new Claude calls count.

/** Longest word (in characters) we will look up. */
export const MAX_WORD_CHARS = 80;
/** Longest sentence of context we send with a word. */
export const MAX_CONTEXT_CHARS = 300;
/** New (uncached) lookups one learner can trigger per hour. */
export const LOOKUPS_PER_HOUR = 60;
