import Anthropic from "@anthropic-ai/sdk";

let client: Anthropic | undefined;

/**
 * One shared Anthropic client. Server only: it reads ANTHROPIC_API_KEY, which
 * must never reach the browser, so only import this from route handlers,
 * server actions or other lib/ai modules.
 */
export function getAnthropic(): Anthropic {
  client ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  return client;
}
