import { beforeEach, describe, expect, it, vi } from "vitest";

const verifyOtp = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { verifyOtp } }) }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

import { verifyCode } from "@/app/login/actions";

describe("verifyCode", () => {
  beforeEach(() => verifyOtp.mockReset().mockResolvedValue({ error: null }));

  it("refuses a bad email or an incomplete code without asking Supabase", async () => {
    expect(await verifyCode("not-an-email", "12345678")).toEqual({ error: "invalid_email" });
    expect(await verifyCode("maya@example.com", "1234567")).toEqual({ error: "invalid_code" });
    expect(await verifyCode("maya@example.com", "")).toEqual({ error: "invalid_code" });
    expect(verifyOtp).not.toHaveBeenCalled();
  });

  it("checks the cleaned code against the trimmed email and sends the learner to Today", async () => {
    await expect(verifyCode(" maya@example.com ", "1234 5678")).rejects.toThrow("redirect:/today");
    expect(verifyOtp).toHaveBeenCalledWith({ email: "maya@example.com", token: "12345678", type: "email" });
  });

  it("says the code did not work when Supabase refuses it, and stays on the page", async () => {
    verifyOtp.mockResolvedValue({ error: { code: "otp_expired", message: "Token has expired or is invalid", status: 403 } });
    expect(await verifyCode("maya@example.com", "87654321")).toEqual({ error: "invalid_code" });
  });

  it("passes on a rate limit and a network failure as what they are", async () => {
    verifyOtp.mockResolvedValue({ error: { status: 429, message: "rate limit" } });
    expect(await verifyCode("maya@example.com", "87654321")).toEqual({ error: "rate_limited" });
    verifyOtp.mockResolvedValue({ error: { name: "AuthRetryableFetchError", status: 0 } });
    expect(await verifyCode("maya@example.com", "87654321")).toEqual({ error: "network" });
  });
});
