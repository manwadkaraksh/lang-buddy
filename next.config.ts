import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {};

// Sentry's build-time wrapper (source maps, the tunnel address for browser reports) is applied to real builds only. In `next dev` it
// made the browser reload every half second ("HMR hash mismatch"), and nothing in development needs it: errors are still reported
// at run time by instrumentation.ts and instrumentation-client.ts.
const isProductionBuild = process.env.NODE_ENV === "production";

export default isProductionBuild
  ? withSentryConfig(nextConfig, {
      // org, project and the auth token come from SENTRY_ORG, SENTRY_PROJECT and SENTRY_AUTH_TOKEN (set in Vercel, never in the repo).
      // Source maps are uploaded only when a token exists, so a build without Sentry works as before.
      sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN },
      silent: !process.env.CI,
      // Browser reports go through our own address so ad blockers do not hide them. proxy.ts lets this path through without sign-in.
      tunnelRoute: "/monitoring",
      telemetry: false,
    })
  : nextConfig;
