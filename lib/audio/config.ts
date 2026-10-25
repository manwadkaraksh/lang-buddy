// Audio limits in one place.

/** Longest text (in characters) one clip may have. The longest line in the course is well under this. */
export const MAX_CLIP_CHARS = 300;
/** New clips one learner can make per hour. Clips that already exist do not count, and the course is pre-made. */
export const NEW_CLIPS_PER_HOUR = 60;
/**
 * New clips for all learners together, per calendar month (UTC): stop at 450,000 characters, under Azure's free 500,000, so the
 * free tier is never used up and never billed. Clips that already exist keep playing; only new ones rest until next month.
 */
export const MONTHLY_CHARACTER_CEILING = 450_000;
/** How long a signed link to a clip works. */
export const CLIP_URL_SECONDS = 60 * 60;
/** Name of the private Supabase Storage bucket. */
export const AUDIO_BUCKET = "audio";
/** Azure output format: small mp3 that plays everywhere. */
export const AZURE_OUTPUT_FORMAT = "audio-24khz-48kbitrate-mono-mp3";
