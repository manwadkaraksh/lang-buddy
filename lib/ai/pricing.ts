// What a Claude call costs, for the spending guard (PRD section 10). Prices are US dollars per million tokens, from Anthropic's
// price list; check them when a model changes. Every number errs on the high side, so the guard stops early rather than late.

type Price = { input: number; output: number; /** Prompts above 100,000 tokens cost more (Haiku 5.5). */ longInput?: number; longOutput?: number };

const PRICES: Record<string, Price> = {
  "claude-haiku-5-5": { input: 0.1, output: 0.5, longInput: 0.5, longOutput: 2.5 },
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-opus-5-5": { input: 4, output: 20 },
};

/** A model that is not in the list (for example a fallback model) is priced like the most expensive one, never as free. */
const UNKNOWN_MODEL_PRICE: Price = { input: 10, output: 50 };

/** Dollars to euros. Deliberately above today's rate, so the estimate leans high. */
export const USD_TO_EUR = 0.95;

const LONG_PROMPT_TOKENS = 100_000;
const CACHE_WRITE_FACTOR = 1.25;

export type ClaudeUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens?: number | null;
  cache_creation_input_tokens?: number | null;
};

/** The cost of one call in millionths of a euro, rounded up. Cached input is priced as ordinary input (higher than the real price). */
export function costMicros(model: string, usage: ClaudeUsage): number {
  const price = PRICES[model] ?? UNKNOWN_MODEL_PRICE;
  const cacheRead = usage.cache_read_input_tokens ?? 0;
  const cacheWrite = usage.cache_creation_input_tokens ?? 0;
  const promptTokens = usage.input_tokens + cacheRead + cacheWrite;
  const isLong = promptTokens > LONG_PROMPT_TOKENS && price.longInput !== undefined;
  const inputPrice = isLong ? price.longInput! : price.input;
  const outputPrice = isLong ? price.longOutput! : price.output;
  const dollars =
    ((usage.input_tokens + cacheRead) * inputPrice + cacheWrite * inputPrice * CACHE_WRITE_FACTOR + usage.output_tokens * outputPrice) / 1_000_000;
  return Math.ceil(dollars * USD_TO_EUR * 1_000_000);
}
