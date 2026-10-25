// Weak-topic rules in one place (PRD 6.2 and 8.12).

/** Quiz answers older than this are ignored. */
export const QUIZ_WINDOW_DAYS = 30;
/** A topic needs at least this many wrong answers in the window to be weak... */
export const MIN_MISTAKES = 2;
/** ...and at least this share of the learner's answers on it wrong, so a few slips among many right answers do not count. */
export const MIN_ERROR_RATE = 0.25;
/** Chat questions older than this are ignored. */
export const CHAT_WINDOW_DAYS = 14;
/** A topic is a chat signal when asked about on at least this many separate days within the window. */
export const MIN_CHAT_DAYS = 3;
/** Most weak topics returned (Focus next shows up to three). */
export const MAX_WEAK_TOPICS = 3;
/** How many go into the tutor's system prompt. */
export const TUTOR_WEAK_TOPICS = 2;

/** A topic's accuracy is shown as a percentage only from this many answers; before that it shows counts. */
export const MIN_ANSWERS_FOR_PERCENT = 5;

/** Days a week the learner aims to practice (Monday to Sunday). Fixed for now; the profile only has a daily minutes goal. */
export const WEEKLY_GOAL_DAYS = 5;
/** Days of activity loaded for the streak. */
export const ACTIVITY_LOOKBACK_DAYS = 120;
/** Weeks shown in the calendar. */
export const CALENDAR_WEEKS = 5;
