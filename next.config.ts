import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {};

export default withSentryConfig(nextConfig, {
  // org, project and the auth token come from SENTRY_ORG, SENTRY_PROJECT and SENTRY_AUTH_TOKEN (set in Vercel, never in the repo).
  // Source maps are uploaded only when a token exists, so a local build or a build without Sentry works as before.
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
  silent: !process.env.CI,
  // Browser reports go through our own address so ad blockers do not hide them. proxy.ts lets this path through without sign-in.
  tunnelRoute: "/monitoring",
  telemetry: false,
});
