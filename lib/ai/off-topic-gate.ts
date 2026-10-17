import { OFF_TOPIC_MARKER } from "@/lib/ai/prompts";

/**
 * Sits between Claude's streamed text and the learner. If the reply starts with
 * the off-topic marker, nothing from Claude is shown (the route sends the fixed
 * decline text instead). Otherwise text passes through, delayed only for the
 * first few characters while we check for the marker.
 */
export function createOffTopicGate() {
  let state: "pending" | "pass" | "off" = "pending";
  let buffer = "";

  return {
    /** Returns the text that is safe to show now. */
    push(chunk: string): string {
      if (state === "pass") return chunk;
      if (state === "off") return "";
      buffer += chunk;
      const start = buffer.trimStart();
      if (start.startsWith(OFF_TOPIC_MARKER)) {
        state = "off";
        buffer = "";
        return "";
      }
      if (OFF_TOPIC_MARKER.startsWith(start)) return ""; // might still become the marker
      state = "pass";
      const out = buffer;
      buffer = "";
      return out;
    },
    /** Call when the stream ends, to release anything still held back. */
    flush(): string {
      if (state !== "pending") return "";
      state = "pass";
      const out = buffer;
      buffer = "";
      return out;
    },
    get isOffTopic() {
      return state === "off";
    },
  };
}
