import { Children } from "react";
import ReactMarkdown from "react-markdown";
import { NoteSuggestionCard } from "@/components/NoteSuggestionCard";
import { TappableText } from "@/components/TappableText";
import { cn } from "@/lib/utils";
import type { ChatSuggestion, SuggestionState } from "@/lib/notes/suggestion";
import { GERMAN_LINK_HREF, deTagsToMarkdown, stripDeTags } from "@/lib/words/de-tags";

/**
 * One chat bubble. The tutor's reply is Markdown, and German wrapped in <de> tags
 * becomes tappable words (Word Collector, 8.3).
 */
function textOf(children: React.ReactNode): string {
  return Children.toArray(children)
    .map((child) => (typeof child === "string" || typeof child === "number" ? String(child) : ""))
    .join("");
}

export function ChatMessage({
  role,
  content,
  isWaiting = false,
  suggestion,
  onSuggestionResolved,
}: {
  role: "user" | "assistant";
  content: string;
  isWaiting?: boolean;
  /** A note the tutor suggested under this reply. */
  suggestion?: ChatSuggestion;
  onSuggestionResolved?: (messageId: string, state: Exclude<SuggestionState, null>) => void;
}) {
  const isUser = role === "user";
  return (
    <li className={cn("flex flex-col gap-2", isUser ? "items-end" : "items-start")}>
      <div
        className={cn(
          "max-w-[85%] rounded-lg px-4 py-3",
          isUser ? "bg-senf-wash text-ink" : "border bg-surface text-ink",
        )}
      >
        <p className="text-label mb-1 uppercase text-ink-2">{isUser ? "You" : "Tutor"}</p>
        {isWaiting ? (
          <p className="text-ink-2 motion-safe:animate-pulse">Your tutor is writing…</p>
        ) : isUser ? (
          <p className="whitespace-pre-wrap break-words">{content}</p>
        ) : (
          <div className="space-y-3 break-words [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-semibold [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
            <ReactMarkdown
              // Only our own German links survive; the tutor cannot put real links in a reply.
              urlTransform={(url) => (url === GERMAN_LINK_HREF ? url : "")}
              components={{
                a: ({ href, children }) =>
                  href === GERMAN_LINK_HREF ? <TappableText text={textOf(children)} context={stripDeTags(content)} /> : <>{children}</>,
              }}
            >
              {deTagsToMarkdown(content)}
            </ReactMarkdown>
          </div>
        )}
      </div>
      {suggestion && onSuggestionResolved && (
        <NoteSuggestionCard suggestion={suggestion} onResolved={onSuggestionResolved} />
      )}
    </li>
  );
}
