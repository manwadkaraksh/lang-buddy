import { describe, expect, it } from "vitest";
import { isGoogleSignInOn } from "@/lib/auth/google";

describe("Continue with Google switch", () => {
  it("is on only when GOOGLE_SIGN_IN is exactly true", () => {
    expect(isGoogleSignInOn({ GOOGLE_SIGN_IN: "true" })).toBe(true);
    expect(isGoogleSignInOn({ GOOGLE_SIGN_IN: "false" })).toBe(false);
    expect(isGoogleSignInOn({ GOOGLE_SIGN_IN: "1" })).toBe(false);
    expect(isGoogleSignInOn({})).toBe(false);
  });
});
