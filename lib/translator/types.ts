export type TranslateErrorKind = "unauthorized" | "invalid" | "rate_limited" | "busy";

/** What /api/translate returns. */
export type TranslateResponse =
  | { translation: string }
  | { wrongLanguage: true }
  | { unusable: true }
  | { error: TranslateErrorKind };

export const TRANSLATE_ERROR_COPY: Record<TranslateErrorKind, string> = {
  unauthorized: "Your session has ended. Please sign in again.",
  invalid: "We couldn't read that text. Check it is between 1 and 500 characters.",
  rate_limited: "You've translated a lot this hour. Take a short break and try again.",
  busy: "We couldn't translate that. Try again.",
};
