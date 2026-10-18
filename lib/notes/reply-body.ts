import { MAX_BODY_CHARS } from "@/lib/notes/config";
import { stripDeTags } from "@/lib/words/de-tags";

/** A tutor reply as note text: Markdown with the <de> tags that make German tappable in chat taken out. */
export function noteBodyFromReply(reply: string): string {
  return stripDeTags(reply).replace(/\r\n/g, "\n").trim();
}

/** Shortens a text to roughly `maxChars`, keeping its gist. */
export type Condense = (text: string, maxChars: number) => Promise<string>;

/**
 * The body of a note saved from a tutor reply: the whole reply when it fits the limit, otherwise a shorter
 * version that keeps the gist (the rules, key tables and examples), never a cut-off one. The shorter version is
 * asked for at 75% of the limit and, if it still comes back too long, at 50%. Returns null when it cannot be made
 * to fit, so the caller can fail the save and let the learner try again.
 */
export async function fitNoteBody(
  reply: string,
  condense: Condense,
  limit: number = MAX_BODY_CHARS,
): Promise<string | null> {
  const text = noteBodyFromReply(reply);
  if (text.length <= limit) return text;

  for (const share of [0.75, 0.5]) {
    const shorter = (await condense(text, Math.floor(limit * share))).trim();
    if (shorter && shorter.length <= limit) return shorter;
  }
  return null;
}
