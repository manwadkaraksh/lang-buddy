import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";

/**
 * One chat bubble. The tutor's reply is Markdown. Making each German word
 * tappable arrives with the Word Collector (8.3); this is where it plugs in.
 */
export function ChatMessage({
  role,
  content,
  isWaiting = false,
}: {
  role: "user" | "assistant";
  content: string;
  isWaiting?: boolean;
}) {
  const isUser = role === "user";
  return (
    <li className={cn("flex", isUser ? "justify-end" : "justify-start")}>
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
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        )}
      </div>
    </li>
  );
}
