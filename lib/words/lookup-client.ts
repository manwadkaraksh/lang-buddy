import { LOOKUP_ERROR_COPY, type LookupResponse, type WordEntry } from "@/lib/words/types";

/** The result of a lookup as the screens use it. A tapped word gives one entry; a dictionary search can give several. */
export type LookupOutcome =
  | { status: "ready"; entries: WordEntry[] }
  | { status: "not_german" }
  | { status: "error"; message: string };

/**
 * Calls /api/words/lookup from the browser. Pass a sentence for a tapped word;
 * leave it out for a dictionary search, which returns every entry that shares the spelling.
 */
export async function fetchLookup(word: string, sentence = ""): Promise<LookupOutcome> {
  try {
    const response = await fetch("/api/words/lookup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ word, sentence }),
    });
    const data = (await response.json().catch(() => null)) as LookupResponse | null;
    if (data && "entry" in data) return { status: "ready", entries: [data.entry] };
    if (data && "entries" in data && data.entries.length > 0) return { status: "ready", entries: data.entries };
    if (data && "notGerman" in data) return { status: "not_german" };
    return { status: "error", message: LOOKUP_ERROR_COPY[data && "error" in data ? data.error : "busy"] };
  } catch {
    return { status: "error", message: "The connection dropped. Check your internet and try again." };
  }
}
