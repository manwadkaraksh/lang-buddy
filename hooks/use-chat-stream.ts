"use client";

import { useCallback, useRef, useState } from "react";
import type { ChatErrorKind, ChatStreamEvent } from "@/lib/ai/chat-errors";

export type ChatItem = { id: string; role: "user" | "assistant"; content: string };

/**
 * Sends a message to /api/chat and reads the streamed reply (one JSON event per line).
 * On failure the learner's bubble is removed and the text is handed back so they can resend.
 */
export function useChatStream(initialConversationId: string, initialMessages: ChatItem[]) {
  const [conversationId, setConversationId] = useState(initialConversationId);
  const [messages, setMessages] = useState<ChatItem[]>(initialMessages);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<ChatErrorKind | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  /** Resolves to the text to put back in the input if sending failed, otherwise null. */
  const send = useCallback(
    async (text: string): Promise<string | null> => {
      const userId = crypto.randomUUID();
      const replyId = crypto.randomUUID();
      setError(null);
      setIsStreaming(true);
      setMessages((prev) => [
        ...prev,
        { id: userId, role: "user", content: text },
        { id: replyId, role: "assistant", content: "" },
      ]);

      const rollback = (kind: ChatErrorKind) => {
        setMessages((prev) => prev.filter((m) => m.id !== userId && m.id !== replyId));
        setError(kind);
        return text;
      };

      const controller = new AbortController();
      abortRef.current = controller;
      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId, message: text }),
          signal: controller.signal,
        });

        if (!response.ok || !response.body) {
          const data = (await response.json().catch(() => null)) as { error?: ChatErrorKind } | null;
          return rollback(data?.error ?? (response.redirected ? "unauthorized" : "busy"));
        }

        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let pending = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          pending += value;
          const lines = pending.split("\n");
          pending = lines.pop() ?? "";
          for (const line of lines) {
            if (!line.trim()) continue;
            const event = JSON.parse(line) as ChatStreamEvent;
            if (event.type === "delta") {
              setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, content: m.content + event.text } : m)));
            } else if (event.type === "error") {
              return rollback(event.kind);
            } else if (event.type === "done" && event.reply) {
              setMessages((prev) => prev.map((m) => (m.id === replyId ? { ...m, content: event.reply! } : m)));
            }
          }
        }
        return null;
      } catch {
        return rollback("network");
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [conversationId],
  );

  /** Starts a fresh conversation. Old messages stay stored until they expire. */
  const startNewChat = useCallback(() => {
    abortRef.current?.abort();
    setConversationId(crypto.randomUUID());
    setMessages([]);
    setError(null);
  }, []);

  return { messages, isStreaming, error, send, startNewChat };
}
