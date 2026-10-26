import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const signInWithPassword = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { signInWithPassword } }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

import { isDemoAccountAvailable } from "@/lib/demo-account";
import { signInDemo } from "@/app/login/actions";

describe("the demo account shortcut", () => {
  beforeEach(() => {
    signInWithPassword.mockReset().mockResolvedValue({ error: null });
    vi.stubEnv("DEMO_USER_EMAIL", "demo@example.com");
    vi.stubEnv("DEMO_USER_PASSWORD", "not-a-real-password");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("is available only in local development", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(isDemoAccountAvailable()).toBe(true);
    vi.stubEnv("NODE_ENV", "production");
    expect(isDemoAccountAvailable()).toBe(false);
    vi.stubEnv("NODE_ENV", "test");
    expect(isDemoAccountAvailable()).toBe(false);
  });

  it("is refused in production without trying to sign in, even with credentials set", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const result = await signInDemo();
    expect(result?.error).toBeTruthy();
    expect(signInWithPassword).not.toHaveBeenCalled();
  });

  it("signs in and goes to Today in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await expect(signInDemo()).rejects.toThrow("redirect:/today");
    expect(signInWithPassword).toHaveBeenCalledTimes(1);
  });
});
