import { Children } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { MarkdownTable } from "@/components/MarkdownTable";
import { NoteSuggestionCard } from "@/components/NoteSuggestionCard";
import { TappableText } from "@/components/TappableText";
import { COMPACT_MARKDOWN_STYLES } from "@/lib/markdown-styles";
import type { ChatSuggestion, SuggestionState } from "@/lib/notes/suggestion";
import { GERMAN_LINK_HREF, deTagsToMarkdown, stripDeTags } from "@/lib/words/de-tags";

function textOf(children: React.ReactNode): string {
  return Children.toArray(children)
    .map((child) => (typeof child === "string" || typeof child === "number" ? String(child) : ""))
    .join("");
}

/**
 * One turn of the chat. The learner's message is a solid brand-coloured bubble on the right. The tutor's
 * reply is a white card: Markdown, with German wrapped in <de> tags turned into tappable words (Word
 * Collector, 8.3). A note the tutor suggests sits under the card as one quiet line.
 */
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
  if (role === "user") {
    return (
      <li className="flex justify-end">
        <div className="max-w-[85%] rounded-[1.75rem_1.75rem_0.5rem_1.75rem] bg-brand px-4 py-2.5 text-[0.9375rem] font-medium leading-normal text-brand-foreground">
          <span className="sr-only">You: </span>
          <p className="whitespace-pre-wrap break-words">{content}</p>
        </div>
      </li>
    );
  }

  return (
    <li className="space-y-1 text-ink">
      <div className="rounded-[1.75rem_1.75rem_1.75rem_0.5rem] border border-line bg-surface p-4 md:p-5">
        <span className="sr-only">Tutor: </span>
        {isWaiting ? (
          <p className="text-[0.9375rem] text-ink-2 motion-safe:animate-pulse">Your tutor is writing…</p>
        ) : (
          <div className={COMPACT_MARKDOWN_STYLES}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              // Only our own German links survive; the tutor cannot put real links in a reply.
              urlTransform={(url) => (url === GERMAN_LINK_HREF ? url : "")}
              components={{
                table: MarkdownTable,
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
