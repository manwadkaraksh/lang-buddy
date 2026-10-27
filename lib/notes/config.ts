// Notes limits and topics in one place. Relative imports only: the seed script uses this file too.

export const NOTE_TOPICS = [
  "Articles",
  "Pronouns",
  "Cases",
  "Prepositions",
  "Verbs",
  "Modal verbs",
  "Separable verbs",
  "Perfekt",
  "Word order",
  "Questions",
  "Adjectives",
  "Plurals",
  "Numbers & time",
  "Greetings & wishes",
  "Phrases",
  "Pronunciation",
  "Other",
] as const;
export type NoteTopic = (typeof NOTE_TOPICS)[number];

/**
 * The name a learner sees when it differs from the stored topic. "Greetings & wishes" covers greetings, introductions, du or Sie,
 * small talk and wishes, so it is shown as "Greetings & small talk"; the stored value stays, so no migration or note file changes.
 */
const TOPIC_DISPLAY_NAMES: Partial<Record<string, string>> = { "Greetings & wishes": "Greetings & small talk" };
export const topicName = (topic: string): string => TOPIC_DISPLAY_NAMES[topic] ?? topic;

export const MAX_TITLE_CHARS = 80;
export const MAX_RULE_CHARS = 200;
// Room for a whole tutor reply with a table: a note saved from chat keeps everything the learner saw.
export const MAX_BODY_CHARS = 6000;
export const MAX_EXCEPTIONS_CHARS = 500;
export const MAX_EXAMPLES = 5;
export const MAX_EXAMPLE_CHARS = 200;

/** Most notes one search returns. */
export const GUIDE_SEARCH_LIMIT = 20;
