import * as Sentry from "@sentry/nextjs";

/** Loads error tracking for the server and the edge runtime when Next.js starts (PRD section 10). */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") await import("./sentry.server.config");
  if (process.env.NEXT_RUNTIME === "edge") await import("./sentry.edge.config");
}

/** Reports errors from pages, server actions and API routes. Without this export, server errors would not reach Sentry. */
export const onRequestError = Sentry.captureRequestError;
