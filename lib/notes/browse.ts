import { isLessonId } from "@/lib/content/lesson-id";
import { isLevelId, levelCode } from "@/lib/content/levels";
import { lessonTagText, levelKeyOf, moduleChipLabel, moduleKeyOf, parseModuleKey, type CourseIndex } from "@/lib/content/course-index";
import { NOTE_TOPICS, type NoteTopic, topicName } from "@/lib/notes/config";
import type { Note, NoteOrigin } from "@/lib/notes/types";
import { normalizeForSearch, type AppliedFilter } from "@/lib/words/list";
import { voicedParts } from "@/lib/content/written";

// How the Notes screen searches, filters, sorts and describes notes. Pure functions, so they are easy to test.

export type NoteKind = "all" | "curated" | "personal";
export type NoteOriginFilter = "all" | NoteOrigin;
export type NoteDateRange = "any" | "7" | "30";
export type NoteSort = "newest" | "oldest" | "title";

/** Everything the learner has chosen on the Notes screen. It lives in the URL, so it survives a reload. */
export type NoteBrowse = {
  query: string;
  kind: NoteKind;
  /** "all" or one of the note topics. */
  topic: string;
  /** "all", or where the notes come from: lessons, the general notes, written by me, or saved from Ask. */
  origin: NoteOriginFilter;
  /** "all" or a level id ("a2"): only the lesson notes of that level. */
  level: string;
  /** "all" or a module id ("a2-m1"): only the curated notes of that module. */
  module: string;
  /** "all" or a lesson id ("a1-12"): only the note of that lesson. */
  lesson: string;
  date: NoteDateRange;
  sort: NoteSort;
};

export const NO_NOTE_BROWSE: NoteBrowse = { query: "", kind: "all", topic: "all", origin: "all", level: "all", module: "all", lesson: "all", date: "any", sort: "newest" };

export const NOTE_SORT_OPTIONS: { value: NoteSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "title", label: "Title A to Z" },
];

export const NOTE_DATE_LABELS: Record<Exclude<NoteDateRange, "any">, string> = {
  "7": "Last 7 days",
  "30": "Last 30 days",
};

export const KIND_LABELS: Record<Exclude<NoteKind, "all">, string> = { curated: "Curated", personal: "Personal" };

/** The "Where from" choices, in this order. */
export const ORIGIN_LABELS: Record<NoteOrigin, string> = {
  lesson: "Lesson notes",
  general: "General notes",
  mine: "Written by me",
  ask: "Saved from Ask",
};

/** How many notes each origin has, for the filter. */
export function countByOrigin(notes: Note[]): Record<NoteOrigin, number> {
  const counts: Record<NoteOrigin, number> = { lesson: 0, general: 0, mine: 0, ask: 0 };
  for (const note of notes) counts[note.origin] += 1;
  return counts;
}

const MAX_QUERY_CHARS = 200;

/** The topic as the learner sees it: a note with no topic is filed under "Other". */
export const topicLabel = (topic: string) => (topic === "Other" ? "No topic" : topicName(topic));

/** Reads the choices from the URL. Anything unknown falls back to the default, so a hand-edited link cannot break the page. */
export function parseNoteBrowse(params: Record<string, string | undefined>): NoteBrowse {
  const kind: NoteKind =
    params.type === "curated" || params.type === "personal"
      ? params.type
      : // Old links to "My notes" open the personal notes.
        params.tab === "mine"
        ? "personal"
        : "all";
  return {
    query: (params.q ?? "").slice(0, MAX_QUERY_CHARS),
    kind,
    topic: NOTE_TOPICS.find((topic) => topic === params.topic) ?? "all",
    origin: (Object.keys(ORIGIN_LABELS) as NoteOrigin[]).find((origin) => origin === params.from) ?? "all",
    level: isLevelId(params.level) ? params.level : "all",
    module: parseModuleKey(params.module),
    lesson: isLessonId(params.lesson) ? params.lesson : "all",
    date: params.date === "7" || params.date === "30" ? params.date : "any",
    sort: params.sort === "oldest" || params.sort === "title" ? params.sort : "newest",
  };
}

/** The choices that differ from the defaults, as URL parameters. */
export function noteBrowseParams(browse: NoteBrowse): Record<string, string> {
  const params: Record<string, string> = {};
  if (browse.query.trim() !== "") params.q = browse.query;
  if (browse.kind !== "all") params.type = browse.kind;
  if (browse.topic !== "all") params.topic = browse.topic;
  if (browse.origin !== "all") params.from = browse.origin;
  if (browse.level !== "all") params.level = browse.level;
  if (browse.module !== "all") params.module = browse.module;
  if (browse.lesson !== "all") params.lesson = browse.lesson;
  if (browse.date !== "any") params.date = browse.date;
  if (browse.sort !== "newest") params.sort = browse.sort;
  return params;
}

const DAY = 24 * 60 * 60 * 1000;

const addedAt = (note: Note) => Date.parse(note.addedAt);

/** Searches title, rule, body, examples, exceptions and topic, filters, then sorts. `now` is a parameter so dates can be tested. */
export function browseNotes(notes: Note[], browse: NoteBrowse, now = Date.now()): Note[] {
  const needles = normalizeForSearch(browse.query).split(/\s+/).filter(Boolean);
  const since = browse.date === "any" ? null : now - Number(browse.date) * DAY;

  const matches = notes.filter((note) => {
    if (browse.kind === "curated" && !note.isSystem) return false;
    if (browse.kind === "personal" && note.isSystem) return false;
    if (browse.topic !== "all" && note.topic !== browse.topic) return false;
    if (browse.origin !== "all" && note.origin !== browse.origin) return false;
    if (browse.level !== "all" && levelKeyOf(note) !== browse.level) return false;
    if (browse.module !== "all" && moduleKeyOf(note) !== browse.module) return false;
    if (browse.lesson !== "all" && note.lessonKey !== browse.lesson) return false;
    if (since !== null && addedAt(note) < since) return false;
    if (needles.length === 0) return true;
    const haystack = normalizeForSearch(
      [
        note.title,
        note.rule,
        note.body,
        note.exceptions,
        topicLabel(note.topic),
        lessonTag(note) ?? "",
        ...note.tags,
        ...note.examples.map((e) => `${e.german} ${e.english}`),
        ...note.written.flatMap((written) => voicedParts(written).map((part) => part.text)),
      ].join(" "),
    );
    return needles.every((needle) => haystack.includes(needle));
  });

  const byNewest = (a: Note, b: Note) => addedAt(b) - addedAt(a);
  if (browse.sort === "oldest") return matches.sort((a, b) => -byNewest(a, b));
  if (browse.sort === "title") {
    return matches.sort(
      (a, b) => normalizeForSearch(a.title).localeCompare(normalizeForSearch(b.title), "de") || byNewest(a, b),
    );
  }
  return matches.sort(byNewest);
}

/** The topics that at least one note has, in the usual order, with how many notes each. */
export function noteTopics(notes: Note[]): { topic: NoteTopic; count: number }[] {
  return NOTE_TOPICS.map((topic) => ({ topic, count: notes.filter((note) => note.topic === topic).length })).filter(
    ({ count }) => count > 0,
  );
}

/** "A1 · Lesson 12 · Module 2" for a curated lesson note, or null for any other note. */
export const lessonTag = (note: Pick<Note, "lessonKey" | "lessonNumber" | "moduleNumber">): string | null => lessonTagText(note);

export type { CourseIndex };

/** One chip per active filter (the search is not a chip). */
export function appliedNoteFilters(browse: NoteBrowse, course: CourseIndex = []): AppliedFilter[] {
  const applied: AppliedFilter[] = [];
  if (browse.kind !== "all") applied.push({ key: "kind", label: KIND_LABELS[browse.kind] });
  if (browse.topic !== "all") applied.push({ key: "topic", label: topicLabel(browse.topic) });
  if (browse.origin !== "all") applied.push({ key: "origin", label: ORIGIN_LABELS[browse.origin] });
  if (browse.level !== "all" && isLevelId(browse.level)) applied.push({ key: "level", label: levelCode(browse.level) });
  if (browse.module !== "all") {
    const entry = course.find((module) => module.id === browse.module);
    applied.push({ key: "module", label: entry ? moduleChipLabel(entry) : "One module" });
  }
  if (browse.lesson !== "all") applied.push({ key: "lesson", label: lessonChipLabel(browse.lesson, course) });
  if (browse.date !== "any") applied.push({ key: "date", label: NOTE_DATE_LABELS[browse.date] });
  return applied;
}

export function withoutNoteFilter(browse: NoteBrowse, key: string): NoteBrowse {
  if (key === "kind") return { ...browse, kind: "all" };
  if (key === "topic") return { ...browse, topic: "all" };
  if (key === "origin") return { ...browse, origin: "all" };
  if (key === "level") return { ...browse, level: "all", module: "all", lesson: "all" };
  if (key === "module") return { ...browse, module: "all", lesson: "all" };
  if (key === "lesson") return { ...browse, lesson: "all" };
  if (key === "date") return { ...browse, date: "any" };
  return browse;
}

/** Clears the filters but keeps the search and the sort. */
export const clearNoteFilters = (browse: NoteBrowse): NoteBrowse => ({
  ...browse,
  kind: "all",
  topic: "all",
  origin: "all",
  level: "all",
  module: "all",
  lesson: "all",
  date: "any",
});

/** A lesson on a filter chip: "A2 · Lesson 3", or "A2 · Exam practice". */
export function lessonChipLabel(lessonKey: string, course: CourseIndex): string {
  const owner = course.find((module) => module.lessons.some((lesson) => lesson.key === lessonKey));
  const lesson = owner?.lessons.find((entry) => entry.key === lessonKey);
  if (!owner || !lesson) return "One lesson";
  return `${levelCode(owner.level)} · ${/-p\d+$/.test(lessonKey) ? "Exam practice" : `Lesson ${lesson.number}`}`;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * "Sun, 18-10-2026". Written in UTC, so the server and the browser always print the same text (no hydration mismatch);
 * the cost is that a note saved just after midnight in a time zone ahead of UTC shows the day before.
 */
export function formatNoteDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const two = (value: number) => String(value).padStart(2, "0");
  return `${WEEKDAYS[date.getUTCDay()]}, ${two(date.getUTCDate())}-${two(date.getUTCMonth() + 1)}-${date.getUTCFullYear()}`;
}

/** Removes Markdown marks so a note can be shown as a few plain lines. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gm, " ") // table divider rows
    .replace(/\|/g, " ")
    .replace(/^\s*#{1,6}\s+/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** The body without its tables: a table read as plain text is a jumble of cells, so a card leaves it out. */
function withoutTables(markdown: string): string {
  return markdown
    .split(/\r?\n/)
    .filter((line) => !line.includes("|"))
    .join("\n");
}

/** The few lines shown on a card: the rule, then the start of the body (without tables). */
export function notePreview(note: Note): string {
  return [note.rule, plainText(withoutTables(note.body))].filter(Boolean).join(" ");
}

const WORDS_PER_MINUTE = 180;

/** Estimated reading time in minutes, at least 1. */
export function readMinutes(note: Note): number {
  const text = [
    note.title,
    note.rule,
    plainText(note.body),
    note.exceptions,
    ...note.examples.map((e) => `${e.german} ${e.english}`),
  ].join(" ");
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}
