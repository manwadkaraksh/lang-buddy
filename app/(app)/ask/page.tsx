import { ChatView } from "@/components/ChatView";
import type { ChatItem } from "@/hooks/use-chat-stream";
import { MESSAGES_SHOWN, retentionCutoff } from "@/lib/ai/chat-config";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Ask" };

export default async function Page() {
  const supabase = await createClient();

  // Newest messages first, then flip: continue the conversation the learner last used.
  const { data } = await supabase
    .from("chat_messages")
    .select("id, conversation_id, role, content")
    .gte("created_at", retentionCutoff())
    .order("created_at", { ascending: false })
    .limit(MESSAGES_SHOWN);

  const rows = data ?? [];
  const conversationId = rows[0]?.conversation_id ?? crypto.randomUUID();
  const initialMessages: ChatItem[] = rows
    .filter((row) => row.conversation_id === conversationId)
    .reverse()
    .map((row) => ({ id: row.id, role: row.role, content: row.content }));

  return <ChatView initialConversationId={conversationId} initialMessages={initialMessages} />;
}
