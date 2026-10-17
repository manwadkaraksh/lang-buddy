import type { TranslationResult } from "@/lib/ai/translate-schema";
import type { TranslateResponse } from "@/lib/translator/types";

/** Turns Claude's answer into what the screen needs. An "ok" answer with no text is treated as unusable. */
export function toTranslateResponse(result: TranslationResult): TranslateResponse {
  if (result.status === "wrong_language") return { wrongLanguage: true };

  const translation = result.translation.trim();
  if (result.status === "unusable" || !translation) return { unusable: true };

  return { translation };
}
