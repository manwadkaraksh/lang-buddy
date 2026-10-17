import { HISTORY_MESSAGES_SENT } from "@/lib/ai/chat-config";

export type StoredMessage = {
  role: "user" | "assistant";
  content: string;
  is_off_topic: boolean;
};

/**
 * Picks what to send to Claude from stored messages (oldest first):
 * drops declined turns, keeps the last N, and makes sure it starts with the
 * learner (the API requires the first message to be from the user).
 */
export function selectHistory(
  rows: StoredMessage[],
  limit: number = HISTORY_MESSAGES_SENT,
): { role: "user" | "assistant"; content: string }[] {
  const kept = rows
    .filter((row) => !row.is_off_topic)
    .slice(-limit)
    .map(({ role, content }) => ({ role, content }));
  while (kept.length > 0 && kept[0].role !== "user") kept.shift();
  return kept;
}
