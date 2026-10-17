// Chat limits in one place. These are cost controls (PRD section 10), so change them here only.

/** Longest message a learner can send. */
export const MAX_MESSAGE_CHARS = 600;
/** How many past messages are sent to Claude with each new one (5 exchanges). */
export const HISTORY_MESSAGES_SENT = 10;
/** How many messages the chat screen loads when you come back. */
export const MESSAGES_SHOWN = 50;
/** Chat history is deleted after this many days (nightly job in migration 0003). */
export const RETENTION_DAYS = 30;
/** Tutor messages one learner can send per hour. */
export const MESSAGES_PER_HOUR = 30;

/** ISO timestamp of the oldest message still worth showing. */
export function retentionCutoff(): string {
  return new Date(Date.now() - RETENTION_DAYS * 24 * 60 * 60 * 1000).toISOString();
}
