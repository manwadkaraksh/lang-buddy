import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";

// What may leave the app in an error report (PRD section 10). Nothing the learner typed, no email address, no cookies, no request
// bodies, no query strings. The only thing kept about a person is the account id, so one error can be counted per learner.

const MAX_TEXT = 200;

export function clip(text: string, max = MAX_TEXT): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

/** A URL without its query string and fragment (a magic-link token or a search text could sit there). */
export function stripQuery(url: string): string {
  return url.split(/[?#]/)[0];
}

/** Breadcrumbs are the trail of events before an error. Clicks and typing carry element text, and console lines carry anything. */
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  const category = breadcrumb.category ?? "";
  if (category === "console") return null;
  if (category.startsWith("ui.")) return { category, type: breadcrumb.type, timestamp: breadcrumb.timestamp };
  if (category === "fetch" || category === "xhr") {
    const data = breadcrumb.data ?? {};
    return {
      category,
      type: breadcrumb.type,
      timestamp: breadcrumb.timestamp,
      data: {
        method: data.method,
        status_code: data.status_code,
        url: typeof data.url === "string" ? stripQuery(data.url) : undefined,
      },
    };
  }
  if (category === "navigation") {
    const data = breadcrumb.data ?? {};
    return {
      category,
      type: breadcrumb.type,
      timestamp: breadcrumb.timestamp,
      data: {
        from: typeof data.from === "string" ? stripQuery(data.from) : undefined,
        to: typeof data.to === "string" ? stripQuery(data.to) : undefined,
      },
    };
  }
  return { category, type: breadcrumb.type, level: breadcrumb.level, timestamp: breadcrumb.timestamp, message: breadcrumb.message ? clip(breadcrumb.message) : undefined };
}

/** Only plain short values survive in "extra": anything nested could hold text from the learner. */
function scrubExtra(extra: Record<string, unknown>): Record<string, unknown> {
  const kept: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(extra)) {
    if (typeof value === "string") kept[key] = clip(value);
    else if (typeof value === "number" || typeof value === "boolean") kept[key] = value;
  }
  return kept;
}

export function scrubEvent<T extends ErrorEvent>(event: T): T {
  const scrubbed: T = { ...event };

  if (event.request) {
    scrubbed.request = { method: event.request.method, url: event.request.url ? stripQuery(event.request.url) : undefined };
  }
  if (event.user) scrubbed.user = event.user.id ? { id: String(event.user.id) } : undefined;
  if (event.message) scrubbed.message = clip(event.message);
  if (event.exception?.values) {
    scrubbed.exception = { ...event.exception, values: event.exception.values.map((value) => ({ ...value, value: value.value ? clip(value.value) : value.value })) };
  }
  if (event.breadcrumbs) {
    scrubbed.breadcrumbs = event.breadcrumbs.map(scrubBreadcrumb).filter((crumb): crumb is Breadcrumb => crumb !== null);
  }
  if (event.extra) scrubbed.extra = scrubExtra(event.extra);
  // The host name of the server is of no use and can identify it.
  delete scrubbed.server_name;
  return scrubbed;
}
