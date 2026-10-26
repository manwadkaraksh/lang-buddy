export type SignInErrorKind = "invalid_email" | "invalid_code" | "rate_limited" | "network" | "unknown";

export const LINK_VALID_FOR = "1 hour";
export const RESEND_SECONDS = 60;

/**
 * How many digits the emailed sign-in code has. It MUST equal the project's setting (Supabase: Authentication > Providers > Email >
 * Email OTP Length), or no code will ever be accepted. Measured on 2026-10-26: the project issues 8 digits (the setting allows 6 to 10).
 */
export const CODE_LENGTH = 8;

type AuthErrorLike = { message?: string; status?: number; code?: string; name?: string };

/** Maps a Supabase auth error to one of the states the sign-in form has copy for. */
export function classifySignInError(error: AuthErrorLike): SignInErrorKind {
  const text = `${error.code ?? ""} ${error.message ?? ""}`.toLowerCase();
  if (error.status === 429 || text.includes("rate_limit") || text.includes("rate limit") || text.includes("security purposes")) {
    return "rate_limited";
  }
  if (error.name === "AuthRetryableFetchError" || error.status === 0 || text.includes("fetch")) {
    return "network";
  }
  if (text.includes("email_address_invalid") || text.includes("invalid") && text.includes("email")) {
    return "invalid_email";
  }
  return "unknown";
}

export const ERROR_COPY: Record<SignInErrorKind, string> = {
  invalid_email: "That doesn't look like an email address yet. Could you check it for typos?",
  invalid_code: "That code didn't work. It may be mistyped or too old. Check it, or send a new one.",
  rate_limited: "You've tried a few times in a row. Give it a minute, then try again.",
  network: "We couldn't reach the server. Check your connection and try again.",
  unknown: "Something went wrong on our side. Please try again in a moment.",
};

export const LINK_PROBLEM_COPY = {
  oauth_failed: "Google sign-in didn't finish. Try again, or use your email below.",
  expired:
    "That sign-in link has expired or was already used. Enter your email and we'll send you a fresh one.",
} as const;

/** What a person types or pastes into the code field, cleaned: digits only (spaces and dashes are dropped), at most the code length. */
export function normalizeCode(value: string): string {
  return value.replace(/\D/g, "").slice(0, CODE_LENGTH);
}

export function isCompleteCode(value: string): boolean {
  return normalizeCode(value).length === CODE_LENGTH;
}

/** Maps the error from checking a code to the state the form has copy for. A wrong and an expired code look the same to Supabase, so they share one message. */
export function classifyCodeError(error: AuthErrorLike): SignInErrorKind {
  const kind = classifySignInError(error);
  if (kind === "rate_limited" || kind === "network") return kind;
  return "invalid_code";
}

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
