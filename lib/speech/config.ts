// Speaking practice limits in one place (PRD 8.11).

/** The longest recording, in seconds. Azure's short-audio scoring allows 30; a line of German is far shorter. */
export const MAX_RECORDING_SECONDS = 15;
/** The longest sentence that can be scored. */
export const MAX_REFERENCE_CHARS = 200;
/** Scored tries one learner can make per hour. */
export const TRIES_PER_HOUR = 40;
/**
 * All learners together, per calendar month (UTC): stop at 4 hours of audio, leaving a margin under Azure's free 5 hours, so
 * the free tier is never used up and never billed. Speaking practice rests until next month; everything else keeps working.
 */
export const MONTHLY_SECONDS_CEILING = 4 * 60 * 60;
/** The format the browser sends: 16 kHz, 16-bit, mono, WAV. */
export const SAMPLE_RATE = 16000;
/** The biggest file accepted: the longest recording plus a little room for the header. */
export const MAX_WAV_BYTES = SAMPLE_RATE * 2 * (MAX_RECORDING_SECONDS + 1) + 44;
/** Scoring that stays under 60 is what Azure itself calls a mispronounced word. */
export const WORD_NEEDS_WORK_BELOW = 60;
export const WORD_GOOD_FROM = 80;
