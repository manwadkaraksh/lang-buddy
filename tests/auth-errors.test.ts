import { describe, expect, it } from "vitest";
import { classifySignInError, isValidEmail } from "@/lib/auth/errors";
import { pickSceneLine, SCENE_LINES } from "@/lib/auth/scene-lines";

describe("classifySignInError", () => {
  it("detects rate limiting", () => {
    expect(classifySignInError({ status: 429, message: "email rate limit exceeded" })).toBe("rate_limited");
    expect(classifySignInError({ code: "over_email_send_rate_limit" })).toBe("rate_limited");
  });
  it("detects network failures", () => {
    expect(classifySignInError({ name: "AuthRetryableFetchError", status: 0 })).toBe("network");
  });
  it("detects invalid emails", () => {
    expect(classifySignInError({ code: "email_address_invalid" })).toBe("invalid_email");
  });
  it("falls back to unknown", () => {
    expect(classifySignInError({ message: "boom" })).toBe("unknown");
  });
});

describe("isValidEmail", () => {
  it("accepts and rejects", () => {
    expect(isValidEmail(" a@b.de ")).toBe(true);
    expect(isValidEmail("a@b")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });
});

describe("pickSceneLine", () => {
  it("covers the whole cast list by index", () => {
    expect(pickSceneLine(() => 0)).toBe(SCENE_LINES[0]);
    expect(pickSceneLine(() => 0.999)).toBe(SCENE_LINES[SCENE_LINES.length - 1]);
  });
});
