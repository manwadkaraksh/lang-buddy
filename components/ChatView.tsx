"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ArrowDown, ArrowUp, MoreHorizontal, SquarePen, Trash2 } from "lucide-react";
import { clearChatHistory } from "@/app/(app)/ask/actions";
import { ChatMessage } from "@/components/ChatMessage";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MAX_MESSAGE_CHARS } from "@/lib/ai/chat-config";
import { CHAT_ERROR_COPY } from "@/lib/ai/chat-errors";
import { useChatStream, type ChatItem } from "@/hooks/use-chat-stream";

// Where "close to the bottom" ends: within this many pixels the chat keeps following new text.
const FOLLOW_DISTANCE_PX = 120;
// The counter only appears when the limit is near.
const COUNTER_FROM = Math.floor(MAX_MESSAGE_CHARS * 0.8);
const MAX_INPUT_HEIGHT_PX = 160;

const STARTERS = [
  { title: "Understand a sentence", text: "Ich gebe dem Mann das Buch.", isGerman: true },
  { title: "Learn a rule", text: "When do I use der, die or das?", isGerman: false },
] as const;

/**
 * The tutor chat. The page's scrolling area is <main>: the conversation scrolls in it and the
 * composer is pinned to its bottom edge, so nothing jumps when the keyboard or the reply length changes.
 * `switcher` is the Chat | Translate switch, shown in the sticky top row beside the chat actions.
 */
export function ChatView({
  switcher,
  initialConversationId,
  initialMessages,
  autoSend,
}: {
  switcher: React.ReactNode;
  initialConversationId: string;
  initialMessages: ChatItem[];
  /** A message to send once, as soon as the chat opens (from "See full conjugation"). */
  autoSend?: string;
}) {
  const { messages, isStreaming, error, send, startNewChat, resolveSuggestion } = useChatStream(
    initialConversationId,
    initialMessages,
  );
  const [text, setText] = useState("");
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);
  const [isClearing, startClearing] = useTransition();
  const [isAwayFromBottom, setIsAwayFromBottom] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);
  const scrollerRef = useRef<HTMLElement | null>(null);
  const followRef = useRef(true);
  const hasAutoSent = useRef(false);

  // Open at the newest message, then follow new text only while the learner is near the bottom.
  // Scrolling up to re-read something is never fought; "Jump to latest" brings them back.
  useEffect(() => {
    const scroller = document.getElementById("main");
    scrollerRef.current = scroller;
    if (!scroller) return;
    scroller.scrollTo({ top: scroller.scrollHeight });
    const onScroll = () => {
      const isNear = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < FOLLOW_DISTANCE_PX;
      followRef.current = isNear;
      setIsAwayFromBottom(!isNear);
    };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller && followRef.current) scroller.scrollTo({ top: scroller.scrollHeight });
  }, [messages]);

  // The box grows with the text, up to a few lines.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, MAX_INPUT_HEIGHT_PX)}px`;
  }, [text]);

  // Sends the message a link asked for, once, and clears it from the address so a reload does not send it again.
  useEffect(() => {
    if (!autoSend || hasAutoSent.current) return;
    hasAutoSent.current = true;
    window.history.replaceState(null, "", "/ask");
    void send(autoSend).then((failedText) => {
      if (failedText) setText(failedText); // give the text back so nothing is lost
    });
  }, [autoSend, send]);

  useEffect(() => {
    if (isConfirmingClear) keepRef.current?.focus();
  }, [isConfirmingClear]);

  async function submit() {
    const message = text.trim();
    if (!message || isStreaming) return;
    setText("");
    followRef.current = true; // sending always brings the learner to the reply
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

  function jumpToLatest() {
    const scroller = scrollerRef.current;
    followRef.current = true;
    scroller?.scrollTo({ top: scroller.scrollHeight });
  }

  const lastMessage = messages[messages.length - 1];
  const isWaiting = isStreaming && lastMessage?.role === "assistant" && lastMessage.content === "";
  const showCounter = text.length >= COUNTER_FROM;

  return (
    <section className="flex flex-1 flex-col">
      <h1 className="sr-only">Ask</h1>

      <div className="sticky top-0 z-10 -mx-4 flex items-center gap-2 bg-background px-4 pb-3 after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-4 after:bg-gradient-to-b after:from-background after:to-transparent md:-mx-8 md:px-8">
        {switcher}
        <div className="ml-auto flex items-center gap-1">
          <Button type="button" variant="outline" onClick={startNewChat} disabled={isStreaming}>
            <SquarePen aria-hidden />
            <span className="max-sm:sr-only">New chat</span>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button type="button" variant="ghost" size="icon" aria-label="Chat options">
                <MoreHorizontal aria-hidden />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                className="min-h-11"
                disabled={isStreaming || messages.length === 0}
                onSelect={() => setIsConfirmingClear(true)}
              >
                <Trash2 aria-hidden /> Clear history
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {isConfirmingClear && (
        <div role="alert" className="mb-3 space-y-3 rounded-lg border bg-surface p-4">
          <p>Delete all your chat history? This can&apos;t be undone.</p>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={clearAll} disabled={isClearing}>
              Yes, delete
            </Button>
            <Button ref={keepRef} type="button" variant="ghost" onClick={() => setIsConfirmingClear(false)}>
              Keep it
            </Button>
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col pb-4 pt-2">
        {messages.length === 0 ? (
          <div className="my-auto space-y-5 py-6">
            <div className="space-y-1">
              <h2 className="text-title-lg">What are you working on?</h2>
              <p className="text-ink-2">Paste a sentence or ask about a rule. I explain at A1 level.</p>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {STARTERS.map((starter) => (
                <li key={starter.title}>
                  <button
                    type="button"
                    onClick={() => {
                      setText(starter.text);
                      inputRef.current?.focus();
                    }}
                    className="flex h-full min-h-11 w-full flex-col gap-1 rounded-lg border bg-surface p-5 text-left transition-colors duration-200 hover:bg-brand-wash focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <span className="text-lg font-extrabold tracking-[-0.02em]">{starter.title}</span>
                    <span
                      lang={starter.isGerman ? "de" : undefined}
                      className="text-ink-2"
                    >
                      {starter.text}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          // role="log" is a polite live region; aria-busy holds announcements until the reply is complete.
          <ol role="log" aria-label="Conversation with your tutor" aria-busy={isStreaming} className="space-y-4">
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
        )}

        <div role="status" aria-live="polite">
          {error && (
            <p className="mt-4 rounded-md border border-line bg-surface p-3 text-sm">
              <span className="font-semibold">Not sent. </span>
              {CHAT_ERROR_COPY[error]}
            </p>
          )}
        </div>
      </div>

      {/* Pinned to the bottom of the scrolling area; the fade keeps text from meeting the box abruptly. */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
        className="sticky bottom-0 z-10 space-y-1 bg-background pb-3 pt-1 before:pointer-events-none before:absolute before:inset-x-0 before:-top-6 before:h-6 before:bg-gradient-to-t before:from-background before:to-transparent md:pb-6"
      >
        {isAwayFromBottom && messages.length > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={jumpToLatest}
            className="absolute -top-14 right-0 bg-surface shadow-md"
          >
            <ArrowDown aria-hidden /> Jump to latest
          </Button>
        )}
        <label htmlFor="chat-input" className="sr-only">
          Message to your tutor
        </label>
        <div className="flex items-end gap-2 rounded-[1.75rem] border border-input bg-surface p-1.5 pl-3 focus-within:border-ring">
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
            rows={1}
            placeholder="Ask or paste a sentence"
            className="max-h-40 min-h-11 flex-1 resize-none bg-transparent px-2 py-2.5 text-base placeholder:text-muted-foreground focus-visible:outline-none"
          />
          <Button type="submit" size="icon" aria-label="Send message" disabled={isStreaming || text.trim().length === 0}>
            <ArrowUp aria-hidden className="!size-5" />
          </Button>
        </div>
        {showCounter && (
          <p className="px-1 text-sm text-ink-2">
            {text.length}/{MAX_MESSAGE_CHARS}
            <span className="sr-only"> characters</span>
          </p>
        )}
      </form>
    </section>
  );
}
