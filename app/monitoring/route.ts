// The tunnel for browser error reports (tunnelRoute in next.config.ts), so ad blockers do not hide them. This handler forwards only the
// report itself to Sentry, never the visitor's cookies or headers. proxy.ts lets /monitoring through without a sign-in.
export { POST } from "@sentry/nextjs/tunnel";
