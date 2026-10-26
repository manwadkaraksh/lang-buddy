import { beforeEach, describe, expect, it, vi } from "vitest";

const exchangeCodeForSession = vi.fn();
const verifyOtp = vi.fn();
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { exchangeCodeForSession, verifyOtp } }) }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

import { GET } from "@/app/auth/confirm/route";
import { NextRequest } from "next/server";

const call = (query: string) => GET(new NextRequest(`http://localhost/auth/confirm${query}`));

describe("/auth/confirm", () => {
  beforeEach(() => {
    exchangeCodeForSession.mockReset().mockResolvedValue({ error: null });
    verifyOtp.mockReset().mockResolvedValue({ error: null });
  });

  it("turns a Google (or link) code into a session and goes to Today", async () => {
    await expect(call("?code=abc")).rejects.toThrow("redirect:/today");
    expect(exchangeCodeForSession).toHaveBeenCalledWith("abc");
  });

  it("sends a learner who pressed Cancel on Google's page back with a Google message, not 'link expired'", async () => {
    await expect(call("?error=access_denied&error_description=User+cancelled")).rejects.toThrow("redirect:/login?error=oauth_failed");
    expect(exchangeCodeForSession).not.toHaveBeenCalled();
  });

  it("still says the link expired for a bad code or a bare visit", async () => {
    exchangeCodeForSession.mockResolvedValue({ error: new Error("bad") });
    await expect(call("?code=old")).rejects.toThrow("redirect:/login?error=link_expired");
    await expect(call("")).rejects.toThrow("redirect:/login?error=link_expired");
  });

  it("keeps the emailed link working (token_hash) and refuses redirects to other sites", async () => {
    await expect(call("?token_hash=h&type=email&next=//evil.example")).rejects.toThrow("redirect:/today");
    expect(verifyOtp).toHaveBeenCalledWith({ type: "email", token_hash: "h" });
  });
});
