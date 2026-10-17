import type { Direction } from "@/lib/translator/config";
import { TRANSLATE_ERROR_COPY, type TranslateResponse } from "@/lib/translator/types";

/** The result of a translation as the screen uses it. */
export type TranslateOutcome =
  | { status: "ready"; translation: string }
  | { status: "wrong_language" }
  | { status: "unusable" }
  | { status: "error"; message: string };

/** Calls /api/translate from the browser. */
export async function fetchTranslation(text: string, direction: Direction): Promise<TranslateOutcome> {
  try {
    const response = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, direction }),
    });
    const data = (await response.json().catch(() => null)) as TranslateResponse | null;
    if (data && "translation" in data) return { status: "ready", translation: data.translation };
    if (data && "wrongLanguage" in data) return { status: "wrong_language" };
    if (data && "unusable" in data) return { status: "unusable" };
    return { status: "error", message: TRANSLATE_ERROR_COPY[data && "error" in data ? data.error : "busy"] };
  } catch {
    return { status: "error", message: "The connection dropped. Check your internet and try again." };
  }
}
