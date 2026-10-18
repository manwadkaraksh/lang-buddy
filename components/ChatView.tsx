"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Send, Trash2 } from "lucide-react";
import { clearChatHistory } from "@/app/(app)/ask/actions";
import { ChatMessage } from "@/components/ChatMessage";
import { Button } from "@/components/ui/button";
import { MAX_MESSAGE_CHARS } from "@/lib/ai/chat-config";
import { CHAT_ERROR_COPY } from "@/lib/ai/chat-errors";
import { useChatStream, type ChatItem } from "@/hooks/use-chat-stream";

const EXAMPLES = ["Ich gebe dem Mann das Buch.", "When do I use der, die or das?"];

export function ChatView({
  initialConversationId,
  initialMessages,
}: {
  initialConversationId: string;
  initialMessages: ChatItem[];
}) {
  const { messages, isStreaming, error, send, startNewChat, resolveSuggestion } = useChatStream(
    initialConversationId,
    initialMessages,
  );
  const [text, setText] = useState("");
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [isClearing, startClearing] = useTransition();
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end", behavior: "auto" });
  }, [messages]);

  async function submit() {
    const message = text.trim();
    if (!message || isStreaming) return;
    setText("");
    const failedText = await send(message);
    if (failedText) setText(failedText); // give the text back so nothing is lost
    inputRef.current?.focus();
  }

  function clearAll() {
    startClearing(async () => {
      await clearChatHistory();
      startNewChat();
      setIsConfirmingClear(false);
    });
  }

  const lastMessage = messages[messages.length - 1];
  const isWaiting = isStreaming && lastMessage?.role === "assistant" && lastMessage.content === "";

  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="font-german text-title-lg mr-auto">Ask</h1>
        <Button type="button" variant="outline" size="sm" onClick={startNewChat} disabled={isStreaming}>
          New chat
        </Button>
        {isConfirmingClear ? (
          <>
            <span className="text-sm text-ink-2">Delete all chat history?</span>
            <Button type="button" variant="outline" size="sm" onClick={clearAll} disabled={isClearing}>
              Yes, delete
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsConfirmingClear(false)}>
              Keep it
            </Button>
          </>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsConfirmingClear(true)}
            disabled={isStreaming || messages.length === 0}
          >
            <Trash2 aria-hidden /> Clear history
          </Button>
        )}
      </div>

      {messages.length === 0 && (
        <div className="space-y-3 rounded-lg border bg-surface p-4">
          <p>Paste a sentence from class, or ask about a German word or rule. I explain at A1 level.</p>
          <ul className="flex flex-wrap gap-2">
            {EXAMPLES.map((example) => (
              <li key={example}>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setText(example);
                    inputRef.current?.focus();
                  }}
                >
                  {example}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* role="log" is a polite live region; aria-busy holds announcements until the reply is complete. */}
      <ol role="log" aria-label="Conversation with your tutor" aria-busy={isStreaming} className="space-y-3">
        {messages.map((m) => (
          <ChatMessage
            key={m.id}
            role={m.role}
            content={m.content}
            isWaiting={isWaiting && m.id === lastMessage.id}
            suggestion={m.suggestion}
            onSuggestionResolved={resolveSuggestion}
          />
        ))}
      </ol>

      <div role="status" aria-live="polite">
        {error && (
          <p className="rounded-md border border-line bg-surface p-3 text-sm">
            <span className="font-semibold">Not sent. </span>
            {CHAT_ERROR_COPY[error]}
          </p>
        )}
      </div>
      <div ref={endRef} />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="sticky bottom-24 space-y-2 rounded-lg border bg-surface p-3 md:bottom-4"
      >
        <label htmlFor="chat-input" className="sr-only">
          Message to your tutor
        </label>
        <textarea
          id="chat-input"
          ref={inputRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
          maxLength={MAX_MESSAGE_CHARS}
          rows={2}
          placeholder="Ask a question or paste a sentence"
          className="w-full resize-none rounded-md border border-input bg-surface px-3 py-2 text-base placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring"
        />
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-ink-2">
            {text.length}/{MAX_MESSAGE_CHARS}
            <span className="sr-only"> characters</span>. Enter sends, Shift+Enter adds a line.
          </span>
          <Button type="submit" disabled={isStreaming || text.trim().length === 0}>
            <Send aria-hidden /> Send
          </Button>
        </div>
      </form>
    </section>
  );
}
