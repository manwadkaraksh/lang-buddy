// Model IDs for every Claude job, so a model change is a one-line edit (PRD section 6).

export const TUTOR_MODEL = "claude-haiku-5-5";
export const LOOKUP_MODEL = "claude-haiku-5-5";
export const TRANSLATOR_MODEL = "claude-haiku-5-5";
export const QUIZ_MODEL = "claude-haiku-5-5";
export const TOPIC_TAGGER_MODEL = "claude-haiku-5-5";
export const NOTE_CONDENSER_MODEL = "claude-haiku-5-5";
// The one-off batch that builds the A1 word list (scripts/build-vocabulary.ts). Haiku, like the live Dictionary, so a list
// word's card matches what a search gives.
export const VOCABULARY_MODEL = "claude-haiku-5-5";
