import type { Speaker } from "@/lib/audio/voices";

/** A lesson line's speaker, including a one-off Swiss accent. Playback and `npm run audio:build` both use this, so they always agree. */
export function speakerOfLine(line: { who: string; look?: number; voice?: string }): Speaker {
  return { who: line.who, look: line.look, locale: line.voice === "de-CH" ? "de-CH" : undefined };
}
