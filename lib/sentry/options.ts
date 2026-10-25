import type { BrowserOptions } from "@sentry/nextjs";
import { scrubBreadcrumb, scrubEvent } from "@/lib/sentry/scrub";

/**
 * The options shared by the browser, the server and the edge (PRD section 10). Errors only: no tracing, no session replay, no
 * personal data by default, and everything that is sent goes through the scrub filter first. Without a DSN the SDK stays off, so
 * local work and tests send nothing.
 */
export function sentryOptions(): BrowserOptions {
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  return {
    dsn,
    enabled: Boolean(dsn),
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV ?? process.env.NODE_ENV,
    // Collect nothing beyond the error itself: no user details picked up automatically, no cookies, headers, request bodies or query
    // strings, no local variable values in stack frames (they could hold what a learner typed), and nothing from AI calls (the app
    // calls Claude, and its prompts and replies hold learner text), database queries or queues.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
      genAI: { inputs: false, outputs: false },
      mcp: { inputs: false, outputs: false },
      databaseQueryData: false,
      queues: false,
    },
    // No performance tracing: only errors count against the quota.
    tracesSampleRate: 0,
    maxBreadcrumbs: 20,
    // A logged error (logger.error) is a message, not a thrown error, so it would have no stack trace. This adds one showing where
    // in our code it was logged. The stack holds file names and line numbers only: variable values are off (see dataCollection).
    attachStacktrace: true,
    beforeSend: (event) => scrubEvent(event),
    beforeBreadcrumb: (breadcrumb) => scrubBreadcrumb(breadcrumb),
    // Things that are not bugs: the browser dropping a request, a navigation cancelled halfway, Next's own redirect signals, and
    // the spending guard resting the tutor on purpose.
    ignoreErrors: [
      "AbortError",
      "NetworkError",
      "Failed to fetch",
      "Load failed",
      "ResizeObserver loop",
      "NEXT_REDIRECT",
      "NEXT_NOT_FOUND",
      /ClaudeRestingError/,
      /Claude is resting/,
      // When a server error makes the browser draw the page again from the top, the theme script (next-themes) is drawn again too,
      // and React objects to a script tag in a client render. It is a side effect that shows up next to the real error, which the
      // server reports itself, so it would only double every crash in the quota.
      /Minified React error #441/,
      /Encountered a script tag while rendering React component/,
    ],
  };
}
