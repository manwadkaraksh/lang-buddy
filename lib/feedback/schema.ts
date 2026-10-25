import { z } from "zod";

// "Send feedback" (PRD 8.14): what the form may contain, how the context the app adds is cleaned, and the hourly limit.

export const FEEDBACK_KINDS = ["bug", "idea", "other"] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_KIND_LABELS: Record<FeedbackKind, string> = {
  bug: "Something is broken",
  idea: "I have an idea",
  other: "Something else",
};

export const MIN_FEEDBACK_CHARS = 10;
export const MAX_FEEDBACK_CHARS = 1000;
export const FEEDBACK_PER_HOUR = 5;

export const feedbackInputSchema = z.object({
  kind: z.enum(FEEDBACK_KINDS),
  message: z.string().trim().min(MIN_FEEDBACK_CHARS).max(MAX_FEEDBACK_CHARS),
  /** The page the learner was on. Cleaned again on the server, so the browser is not trusted. */
  page: z.string().max(500).default(""),
  viewport: z.string().max(16).default(""),
  theme: z.string().max(16).default(""),
});

export type FeedbackInput = z.input<typeof feedbackInputSchema>;

/** Only the path of the page: no query string and no fragment, and a sensible length. */
export function cleanPage(raw: string): string {
  const path = raw.split(/[?#]/)[0].trim();
  if (!path.startsWith("/")) return "";
  return path.slice(0, 200);
}

/** A window size such as "390x844", or nothing if it does not look like one. */
export function cleanViewport(raw: string): string {
  return /^\d{2,5}x\d{2,5}$/.test(raw.trim()) ? raw.trim() : "";
}

export function cleanTheme(raw: string): "light" | "dark" | "" {
  return raw === "light" || raw === "dark" ? raw : "";
}

const BROWSERS: [RegExp, string][] = [
  [/Edg(?:e|A|iOS)?\/(\d+)/, "Edge"],
  [/OPR\/(\d+)/, "Opera"],
  [/(?:Firefox|FxiOS)\/(\d+)/, "Firefox"],
  [/(?:Chrome|CriOS)\/(\d+)/, "Chrome"],
  [/Version\/(\d+)[\d.]*.*Safari/, "Safari"],
];

const SYSTEMS: [RegExp, string][] = [
  [/Windows/, "Windows"],
  [/Android/, "Android"],
  [/iPhone|iPad|iPod/, "iOS"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];

/** "Chrome 130 on Windows" from the user-agent text. Only the browser, its major version and the system are kept. */
export function summariseBrowser(userAgent: string | null | undefined): string {
  if (!userAgent) return "";
  const browser = BROWSERS.map(([pattern, name]) => {
    const match = userAgent.match(pattern);
    return match ? `${name} ${match[1]}` : null;
  }).find(Boolean);
  const system = SYSTEMS.find(([pattern]) => pattern.test(userAgent))?.[1];
  return [browser ?? "Unknown browser", system ? `on ${system}` : ""].filter(Boolean).join(" ").slice(0, 80);
}

const PAGE_LABELS: Record<string, string> = {
  today: "Today",
  learn: "Learn",
  ask: "Ask",
  practice: "Practice",
  collection: "Collection",
  dictionary: "Dictionary",
  progress: "Progress",
};

/** The tab a path belongs to, in words ("Learn" for a lesson), for the list of what is sent. */
export function pageLabel(path: string): string {
  return PAGE_LABELS[path.split("/")[1] ?? ""] ?? "this page";
}

/** The path without the lesson in it, for a report where the learner removed the lesson. */
export function lessonlessPage(path: string): string {
  return path.replace(/^(\/learn)\/.*$/, "$1");
}

export function isOverFeedbackLimit(sentLastHour: number, limit: number = FEEDBACK_PER_HOUR): boolean {
  return sentLastHour >= limit;
}

export type SendFeedbackResult = { ok: true } | { ok: false; reason: "unauthorized" | "invalid" | "too_many" | "busy" };

export const FEEDBACK_ERROR_COPY: Record<Extract<SendFeedbackResult, { ok: false }>["reason"], string> = {
  unauthorized: "Your session has ended. Please sign in again.",
  invalid: "Add a few words so we know what to look at.",
  too_many: "You've sent a few already. Try again a little later.",
  busy: "We couldn't send that. Try again.",
};
