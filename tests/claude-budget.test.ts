import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { costMicros } from "@/lib/ai/pricing";

const rpc = vi.fn();
const insert = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ rpc: (...args: unknown[]) => ({ single: () => rpc(...args) }), from: () => ({ insert }) }),
}));

import {
  assertClaudeAvailable,
  checkClaudeBudget,
  ClaudeRestingError,
  decideBudget,
  isOverWarning,
  readEnabled,
  readMonthlyBudgetEur,
  recordClaudeUsage,
  resetBudgetCache,
} from "@/lib/ai/budget";

const EUR = 1_000_000;

describe("what a call costs", () => {
  it("prices Haiku 5.5 per million tokens, rounded up, with the dollar-to-euro rate leaning high", () => {
    // 100,000 input at $0.10 and 100,000 output at $0.50 per million = $0.06 = 0.057 euro at 0.95
    expect(costMicros("claude-haiku-5-5", { input_tokens: 100_000, output_tokens: 100_000 })).toBe(57_000);
    expect(costMicros("claude-haiku-5-5", { input_tokens: 0, output_tokens: 0 })).toBe(0);
    expect(costMicros("claude-haiku-5-5", { input_tokens: 1, output_tokens: 1 })).toBeGreaterThan(0);
  });

  it("counts cached input like ordinary input and cache writes a quarter higher", () => {
    const plain = costMicros("claude-haiku-5-5", { input_tokens: 2000, output_tokens: 0 });
    expect(costMicros("claude-haiku-5-5", { input_tokens: 1000, output_tokens: 0, cache_read_input_tokens: 1000 })).toBe(plain);
    expect(costMicros("claude-haiku-5-5", { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 50_000 })).toBe(5938); // 50,000 x $0.10 x 1.25 per million = $0.00625 = 0.0059375 euro, rounded up
  });

  it("uses the higher price for prompts above 100,000 tokens", () => {
    const short = costMicros("claude-haiku-5-5", { input_tokens: 100_000, output_tokens: 0 });
    const long = costMicros("claude-haiku-5-5", { input_tokens: 100_001, output_tokens: 0 });
    expect(long).toBeGreaterThan(short * 4);
  });

  it("prices a model it does not know like the most expensive one, never as free", () => {
    const unknown = costMicros("claude-something-new", { input_tokens: 1_000_000, output_tokens: 0 });
    expect(unknown).toBe(Math.ceil(10 * 0.95 * EUR));
  });
});

describe("the budget decision", () => {
  const base = { monthlyBudgetEur: 10, enabled: true };

  it("lets Claude run while the month and the day are under their limits", () => {
    expect(decideBudget({ ...base, monthMicros: 0, dayMicros: 0 })).toBe("ok");
    expect(decideBudget({ ...base, monthMicros: 5 * EUR, dayMicros: 0.99 * EUR })).toBe("ok");
  });

  it("rests for the day at a tenth of the monthly budget", () => {
    expect(decideBudget({ ...base, monthMicros: 3 * EUR, dayMicros: 1 * EUR })).toBe("resting_today");
  });

  it("rests for the month at the whole budget, whatever the day says", () => {
    expect(decideBudget({ ...base, monthMicros: 10 * EUR, dayMicros: 0 })).toBe("resting_month");
    expect(decideBudget({ ...base, monthMicros: 12 * EUR, dayMicros: 2 * EUR })).toBe("resting_month");
  });

  it("is off when the switch is off", () => {
    expect(decideBudget({ ...base, enabled: false, monthMicros: 0, dayMicros: 0 })).toBe("off");
  });

  it("warns from 80% of the month", () => {
    expect(isOverWarning(7.99 * EUR, 10)).toBe(false);
    expect(isOverWarning(8 * EUR, 10)).toBe(true);
  });
});

describe("settings from the environment", () => {
  it("reads the budget, and falls back to 10 euro for a missing or bad value instead of switching the guard off", () => {
    expect(readMonthlyBudgetEur("25")).toBe(25);
    expect(readMonthlyBudgetEur("2.5")).toBe(2.5);
    for (const bad of [undefined, "", "  ", "abc", "0", "-3", "Infinity"]) expect(readMonthlyBudgetEur(bad)).toBe(10);
  });

  it("is switched off only by CLAUDE_ENABLED=false", () => {
    expect(readEnabled(undefined)).toBe(true);
    expect(readEnabled("true")).toBe(true);
    expect(readEnabled("false")).toBe(false);
    expect(readEnabled(" False ")).toBe(false);
  });
});

describe("checking the totals", () => {
  beforeEach(() => {
    resetBudgetCache();
    rpc.mockReset();
    insert.mockReset();
    vi.stubEnv("CLAUDE_ENABLED", "");
    vi.stubEnv("CLAUDE_MONTHLY_BUDGET_EUR", "10");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("asks the database for this month and today, in UTC", async () => {
    rpc.mockResolvedValue({ data: { month_micros: 1 * EUR, day_micros: 0 }, error: null });
    await checkClaudeBudget(new Date("2026-10-25T15:30:00Z"));
    expect(rpc).toHaveBeenCalledWith("claude_spend", { month_start: "2026-10-01T00:00:00.000Z", day_start: "2026-10-25T00:00:00.000Z" });
  });

  it("rests when the totals are over a limit, and reads the totals as numbers even when the database sends strings", async () => {
    rpc.mockResolvedValue({ data: { month_micros: "10500000", day_micros: "100" }, error: null });
    expect(await checkClaudeBudget()).toBe("resting_month");
    await expect(assertClaudeAvailable()).rejects.toBeInstanceOf(ClaudeRestingError);
  });

  it("does not ask the database again within a few seconds", async () => {
    rpc.mockResolvedValue({ data: { month_micros: 0, day_micros: 0 }, error: null });
    const now = new Date("2026-10-25T12:00:00Z");
    await checkClaudeBudget(now);
    await checkClaudeBudget(new Date(now.getTime() + 5_000));
    expect(rpc).toHaveBeenCalledTimes(1);
    await checkClaudeBudget(new Date(now.getTime() + 11_000));
    expect(rpc).toHaveBeenCalledTimes(2);
  });

  it("stays open when the totals cannot be read, because the Anthropic Console limit is the hard stop", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect(await checkClaudeBudget()).toBe("ok");
  });

  it("is off without asking the database when CLAUDE_ENABLED is false", async () => {
    vi.stubEnv("CLAUDE_ENABLED", "false");
    expect(await checkClaudeBudget()).toBe("off");
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe("recording a call", () => {
  beforeEach(() => {
    insert.mockReset();
    vi.stubEnv("SUPABASE_SECRET_KEY", "x");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://localhost");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("writes the job, model, tokens and cost, and nothing about the learner or the text", async () => {
    insert.mockResolvedValue({ error: null });
    await recordClaudeUsage("tutor", "claude-haiku-5-5", { input_tokens: 1200, output_tokens: 300, cache_read_input_tokens: 50 });
    expect(insert).toHaveBeenCalledTimes(1);
    const row = insert.mock.calls[0][0];
    expect(Object.keys(row).sort()).toEqual(["cache_read_tokens", "cost_micros", "input_tokens", "job", "model", "output_tokens"]);
    expect(row).toMatchObject({ job: "tutor", model: "claude-haiku-5-5", input_tokens: 1200, output_tokens: 300, cache_read_tokens: 50 });
    expect(row.cost_micros).toBeGreaterThan(0);
  });

  it("never throws when the write fails", async () => {
    insert.mockResolvedValue({ error: { message: "nope" } });
    await expect(recordClaudeUsage("tutor", "claude-haiku-5-5", { input_tokens: 1, output_tokens: 1 })).resolves.toBeUndefined();
  });
});
