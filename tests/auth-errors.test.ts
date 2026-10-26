import { describe, expect, it } from "vitest";
import {
  classifyCodeError,
  classifySignInError,
  CODE_LENGTH,
  ERROR_COPY,
  isCompleteCode,
  isValidEmail,
  LINK_PROBLEM_COPY,
  normalizeCode,
} from "@/lib/auth/errors";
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

describe("the emailed sign-in code", () => {
  it("keeps only digits, drops spaces and dashes, and stops at the code length", () => {
    expect(normalizeCode("1234 5678")).toBe("12345678");
    expect(normalizeCode("12-34-56-78")).toBe("12345678");
    expect(normalizeCode("abc12x")).toBe("12");
    expect(normalizeCode("1234567890")).toBe("12345678");
    expect(normalizeCode("")).toBe("");
  });

  it("is complete at exactly the code length the Supabase project issues (8 digits)", () => {
    expect(CODE_LENGTH).toBe(8);
    expect(isCompleteCode("1234567")).toBe(false);
    expect(isCompleteCode("12345678")).toBe(true);
    expect(isCompleteCode(" 1234 5678 ")).toBe(true);
  });

  it("turns a wrong or expired code into one message, but keeps rate limits and network trouble apart", () => {
    expect(classifyCodeError({ code: "otp_expired", message: "Token has expired or is invalid", status: 403 })).toBe("invalid_code");
    expect(classifyCodeError({ message: "boom" })).toBe("invalid_code");
    expect(classifyCodeError({ status: 429 })).toBe("rate_limited");
    expect(classifyCodeError({ name: "AuthRetryableFetchError", status: 0 })).toBe("network");
  });

  it("has words for every kind of sign-in problem, including the Google one", () => {
    for (const kind of ["invalid_email", "invalid_code", "rate_limited", "network", "unknown"] as const) {
      expect(ERROR_COPY[kind].length).toBeGreaterThan(10);
    }
    expect(LINK_PROBLEM_COPY.oauth_failed).toContain("Google");
  });
});
