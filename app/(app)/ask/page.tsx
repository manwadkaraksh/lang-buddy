import { ChatView } from "@/components/ChatView";
import { PageContainer } from "@/components/PageContainer";
import { TranslatorView } from "@/components/TranslatorView";
import { ViewSwitch } from "@/components/ViewSwitch";
import type { ChatItem } from "@/hooks/use-chat-stream";
import { MESSAGES_SHOWN, retentionCutoff } from "@/lib/ai/chat-config";
import { createClient } from "@/lib/supabase/server";
import { noteSuggestionSchema, type SuggestionState } from "@/lib/notes/suggestion";
import { MAX_TRANSLATE_CHARS, parseDirection } from "@/lib/translator/config";
import { conjugationMessage, parseConjugationVerb } from "@/lib/words/conjugation-link";

export const metadata = { title: "Ask" };

const VIEWS = [
  { id: "chat", label: "Chat" },
  { id: "translator", label: "Translate" },
] as const;

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ view?: string; text?: string | string[]; dir?: string; conjugate?: string | string[] }>;
}) {
  const { view, text, dir, conjugate } = await searchParams;
  const current = view === "translator" ? "translator" : "chat";

  // Same switch, same place, in both views, so changing view never moves it.
  const switcher = <ViewSwitch label="Ask view" basePath="/ask" views={VIEWS} current={current} />;

  if (current === "translator") {
    return (
      <PageContainer className="space-y-6">
        {switcher}
        <TranslatorView
          // A link from the Dictionary can fill in the text; nothing is sent until the learner presses Translate.
          initialText={((Array.isArray(text) ? text[0] : text) ?? "").slice(0, MAX_TRANSLATE_CHARS)}
          initialDirection={parseDirection(dir)}
        />
      </PageContainer>
    );
  }

  // The chat keeps its composer pinned to the bottom of the screen, so the page has no bottom padding of its own.
  return (
    <PageContainer className="flex flex-col pb-0 md:pb-0">
      <Chat switcher={switcher} conjugateVerb={parseConjugationVerb(conjugate)} />
    </PageContainer>
  );
}

async function Chat({ switcher, conjugateVerb }: { switcher: React.ReactNode; conjugateVerb: string | null }) {
  // "See full conjugation" in the Dictionary: a fresh conversation that sends the question as soon as it opens.
  if (conjugateVerb) {
    return (
      <ChatView
        switcher={switcher}
        initialConversationId={crypto.randomUUID()}
        initialMessages={[]}
        autoSend={conjugationMessage(conjugateVerb)}
      />
    );
  }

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

  return <ChatView switcher={switcher} initialConversationId={conversationId} initialMessages={initialMessages} />;
}
