import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { MAX_MESSAGE_CHARS } from "@/lib/ai/chat-config";
import type { ChatErrorKind, ChatStreamEvent } from "@/lib/ai/chat-errors";
import { selectHistory, type StoredMessage } from "@/lib/ai/history";
import { createOffTopicGate } from "@/lib/ai/off-topic-gate";
import { OFF_TOPIC_REPLY } from "@/lib/ai/prompts";
import { countMessagesLastHour, isOverHourlyLimit } from "@/lib/ai/rate-limit";
import { streamTutorReply } from "@/lib/ai/tutor";
import { logger } from "@/lib/logger";

const bodySchema = z.object({
  conversationId: z.string().uuid(),
  message: z.string().trim().min(1).max(MAX_MESSAGE_CHARS),
});

function errorResponse(kind: ChatErrorKind, status: number) {
  return Response.json({ error: kind }, { status });
}

/**
 * POST /api/chat. Checks the session, applies the hourly limit, saves the
 * learner's message, streams Claude's reply as one JSON event per line, then
 * saves the reply. The user id always comes from the session, never the body.
 */
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return errorResponse("unauthorized", 401);

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return errorResponse("invalid_message", 400);
  const { conversationId, message } = parsed.data;

  try {
    if (isOverHourlyLimit(await countMessagesLastHour(supabase, user.id))) {
      return errorResponse("rate_limited", 429);
    }
  } catch (error) {
    logger.error("chat rate-limit check failed", { error: String(error) });
    return errorResponse("busy", 503);
  }

  const { data: profile } = await supabase.from("profiles").select("level").eq("id", user.id).maybeSingle();
  const level = profile?.level ?? "A1";

  // Save the learner's message first, then build history from the database
  // (never trust the browser to send history: it could fake assistant turns).
  const { data: saved, error: saveError } = await supabase
    .from("chat_messages")
    .insert({ user_id: user.id, conversation_id: conversationId, role: "user", content: message })
    .select("id")
    .single();
  if (saveError || !saved) {
    logger.error("chat save failed", { error: saveError?.message });
    return errorResponse("busy", 503);
  }
  const userMessageId = saved.id as string;

  // Newest 30 rows are plenty: declined turns are dropped, then the last 10 are kept.
  const { data: recent } = await supabase
    .from("chat_messages")
    .select("role, content, is_off_topic")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(30);
  const history = selectHistory(((recent ?? []) as StoredMessage[]).reverse());
  // The new message may itself turn out to be off-topic; it is still sent so Claude can decline it.
  if (history.length === 0 || history[history.length - 1].content !== message) {
    history.push({ role: "user", content: message });
  }

  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: ChatStreamEvent) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      // On any failure the learner's message is removed, so retrying doesn't leave duplicates in history.
      const fail = async (kind: ChatErrorKind) => {
        await supabase.from("chat_messages").delete().eq("id", userMessageId);
        send({ type: "error", kind });
      };

      try {
        const gate = createOffTopicGate();
        let reply = "";
        let stopReason: string | null = null;

        for await (const event of streamTutorReply({ level, history, signal: request.signal })) {
          if (event.type === "text") {
            const visible = gate.push(event.text);
            if (visible) {
              reply += visible;
              send({ type: "delta", text: visible });
            }
          } else {
            stopReason = event.stopReason;
          }
        }
        const rest = gate.flush();
        if (rest) {
          reply += rest;
          send({ type: "delta", text: rest });
        }

        if (stopReason === "refusal") return await fail("refusal");

        if (gate.isOffTopic) {
          await supabase.from("chat_messages").update({ is_off_topic: true }).eq("id", userMessageId);
          await supabase.from("chat_messages").insert({
            user_id: user.id,
            conversation_id: conversationId,
            role: "assistant",
            content: OFF_TOPIC_REPLY,
            is_off_topic: true,
          });
          send({ type: "done", offTopic: true, reply: OFF_TOPIC_REPLY });
          return;
        }

        if (!reply.trim()) return await fail("busy");

        await supabase.from("chat_messages").insert({
          user_id: user.id,
          conversation_id: conversationId,
          role: "assistant",
          content: reply,
        });
        send({ type: "done", offTopic: false });
      } catch (error) {
        // API error messages describe the request problem, never the learner's text, so they are safe to log.
        logger.error(
          "tutor stream failed",
          error instanceof Anthropic.APIError
            ? { type: `${error.name} ${error.status}`, detail: error.message }
            : { type: String(error) },
        );
        await fail("busy");
      } finally {
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
