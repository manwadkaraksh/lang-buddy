export type SignInErrorKind = "invalid_email" | "rate_limited" | "network" | "unknown";

export const LINK_VALID_FOR = "1 hour";
export const RESEND_SECONDS = 60;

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
  rate_limited: "You've asked for a few links in a row. Give it a minute, then try again.",
  network: "We couldn't reach the server. Check your connection and try again.",
  unknown: "Something went wrong on our side. Please try again in a moment.",
};

export const LINK_PROBLEM_COPY = {
  expired:
    "That sign-in link has expired or was already used. Enter your email and we'll send you a fresh one.",
} as const;

export function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}
