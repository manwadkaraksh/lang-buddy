import { beforeEach, describe, expect, it, vi } from "vitest";

const getClaims = vi.fn();
const getUser = vi.fn();
const maybeSingle = vi.fn();
const eq = vi.fn(() => ({ maybeSingle }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));

vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { getClaims, getUser }, from }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`REDIRECT ${path}`);
  },
}));

import { requireProfile } from "@/lib/profile/queries";

beforeEach(() => {
  vi.clearAllMocks();
});

describe("requireProfile", () => {
  it("takes the learner's id from the signed token and does not ask Supabase Auth (no getUser round trip)", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-1" } }, error: null });
    maybeSingle.mockResolvedValue({ data: { display_name: "Akshata", daily_goal_minutes: 15, level: "A1", created_at: "2026-10-01T00:00:00Z" } });
    const { user, profile } = await requireProfile();
    expect(user).toEqual({ id: "user-1", created_at: "2026-10-01T00:00:00Z" });
    expect(profile?.display_name).toBe("Akshata");
    expect(getUser).not.toHaveBeenCalled();
    expect(eq).toHaveBeenCalledWith("id", "user-1");
  });

  it("sends a signed-out visitor to the login page without reading any profile", async () => {
    getClaims.mockResolvedValue({ data: null, error: { message: "no session" } });
    await expect(requireProfile()).rejects.toThrow("REDIRECT /login");
    expect(from).not.toHaveBeenCalled();
  });

  it("still returns the id when the profile row is missing, with no account date", async () => {
    getClaims.mockResolvedValue({ data: { claims: { sub: "user-2" } }, error: null });
    maybeSingle.mockResolvedValue({ data: null });
    const result = await requireProfile();
    expect(result.user).toEqual({ id: "user-2", created_at: undefined });
    expect(result.profile).toBeNull();
  });
});
