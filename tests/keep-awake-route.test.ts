import { beforeEach, describe, expect, it, vi } from "vitest";

const select = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({ from: () => ({ select }) }),
}));
const logError = vi.fn();
vi.mock("@/lib/logger", () => ({ logger: { error: (...args: unknown[]) => logError(...args) } }));

import { GET } from "@/app/api/cron/keep-awake/route";

const call = (authorization?: string) =>
  GET(new Request("http://localhost/api/cron/keep-awake", { headers: authorization ? { authorization } : {} }));

describe("keep-awake cron route", () => {
  beforeEach(() => {
    select.mockReset().mockResolvedValue({ error: null });
    logError.mockReset();
    process.env.CRON_SECRET = "test-secret";
  });

  it("refuses a missing or wrong secret without touching the database", async () => {
    expect((await call()).status).toBe(401);
    expect((await call("Bearer nope")).status).toBe(401);
    expect(select).not.toHaveBeenCalled();
  });

  it("refuses every request when no secret is configured", async () => {
    delete process.env.CRON_SECRET;
    expect((await call("Bearer undefined")).status).toBe(401);
    expect((await call("Bearer ")).status).toBe(401);
  });

  it("reads once and answers ok with the right secret", async () => {
    const response = await call("Bearer test-secret");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(select).toHaveBeenCalledTimes(1);
  });

  it("answers 500 and logs when the database fails", async () => {
    select.mockResolvedValue({ error: new Error("db down") });
    const response = await call("Bearer test-secret");
    expect(response.status).toBe(500);
    expect(logError).toHaveBeenCalledTimes(1);
  });
});
