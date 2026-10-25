import * as Sentry from "@sentry/nextjs";
import { sentryOptions } from "@/lib/sentry/options";

// The browser side of error tracking. Errors only; see lib/sentry/options.ts for what is left out and what is scrubbed.
Sentry.init(sentryOptions());
