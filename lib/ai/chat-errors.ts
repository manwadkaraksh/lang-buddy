import { RESTING_COPY } from "@/lib/ai/resting-copy";
import { MESSAGES_PER_HOUR } from "@/lib/ai/chat-config";
import type { NoteSuggestion } from "@/lib/notes/suggestion";

export type ChatErrorKind =
  | "unauthorized"
  | "invalid_message"
  | "rate_limited"
  | "resting"
  | "busy"
  | "refusal"
  | "network";

/** Kind, specific copy for each failure. Shown in the chat screen. */
export const CHAT_ERROR_COPY: Record<ChatErrorKind, string> = {
  unauthorized: "Your session has ended. Please sign in again.",
  invalid_message: "That message is empty or too long. Try a shorter one.",
  rate_limited: `You've reached the limit of ${MESSAGES_PER_HOUR} messages per hour. Take a break and try again soon.`,
  resting: RESTING_COPY,
  busy: "The tutor is busy, try again.",
  refusal: "The tutor couldn't answer that one. Try asking it in a different way.",
  network: "The connection dropped. Check your internet and try again.",
};

/** Events the chat route streams back, one JSON object per line. */
export type ChatStreamEvent =
  | { type: "delta"; text: string }
  | { type: "done"; offTopic: boolean; reply?: string; messageId?: string; suggestion?: NoteSuggestion }
  | { type: "error"; kind: ChatErrorKind };
