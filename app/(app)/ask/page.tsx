import { ChatView } from "@/components/ChatView";
import { TranslatorView } from "@/components/TranslatorView";
import { ViewSwitch } from "@/components/ViewSwitch";
import type { ChatItem } from "@/hooks/use-chat-stream";
import { MESSAGES_SHOWN, retentionCutoff } from "@/lib/ai/chat-config";
import { createClient } from "@/lib/supabase/server";
import { noteSuggestionSchema, type SuggestionState } from "@/lib/notes/suggestion";
import { MAX_TRANSLATE_CHARS, parseDirection } from "@/lib/translator/config";

export const metadata = { title: "Ask" };

const VIEWS = [
  { id: "chat", label: "Chat" },
  { id: "translator", label: "Translator" },
] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; text?: string | string[]; dir?: string }>;
}) {
  const { view, text, dir } = await searchParams;
  const current = view === "translator" ? "translator" : "chat";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <ViewSwitch label="Ask view" basePath="/ask" views={VIEWS} current={current} />
      {current === "translator" ? (
        <TranslatorView
          // A link from the Dictionary can fill in the text; nothing is sent until the learner presses Translate.
          initialText={((Array.isArray(text) ? text[0] : text) ?? "").slice(0, MAX_TRANSLATE_CHARS)}
          initialDirection={parseDirection(dir)}
        />
      ) : (
        <Chat />
      )}
    </div>
  );
}

async function Chat() {
  const supabase = await createClient();

  // Newest messages first, then flip: continue the conversation the learner last used.
  const { data } = await supabase
    .from("chat_messages")
    .select("id, conversation_id, role, content, suggested_note, suggestion_state")
    .gte("created_at", retentionCutoff())
    .order("created_at", { ascending: false })
    .limit(MESSAGES_SHOWN);

  const rows = data ?? [];
  const conversationId = rows[0]?.conversation_id ?? crypto.randomUUID();
  const initialMessages: ChatItem[] = rows
    .filter((row) => row.conversation_id === conversationId)
    .reverse()
    .map((row): ChatItem => {
      // A stored suggestion that no longer matches the schema is simply not shown.
      const note = noteSuggestionSchema.safeParse(row.suggested_note);
      return {
        id: row.id,
        role: row.role,
        content: row.content,
        ...(note.success
          ? { suggestion: { messageId: row.id, note: note.data, state: row.suggestion_state as SuggestionState } }
          : {}),
      };
    });

  return <ChatView initialConversationId={conversationId} initialMessages={initialMessages} />;
}
