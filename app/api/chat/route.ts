import Anthropic from "@anthropic-ai/sdk";
import { after } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { MAX_MESSAGE_CHARS } from "@/lib/ai/chat-config";
import type { ChatErrorKind, ChatStreamEvent } from "@/lib/ai/chat-errors";
import { selectHistory, type StoredMessage } from "@/lib/ai/history";
import { checkClaudeBudget } from "@/lib/ai/budget";
import { createOffTopicGate } from "@/lib/ai/off-topic-gate";
import { OFF_TOPIC_REPLY } from "@/lib/ai/prompts";
import { countMessagesLastHour, isOverHourlyLimit } from "@/lib/ai/rate-limit";
import { tagChatTopic } from "@/lib/ai/tag-chat-topic";
import { streamTutorReply } from "@/lib/ai/tutor";
import { TUTOR_WEAK_TOPICS } from "@/lib/progress/config";
import { loadWeakTopics } from "@/lib/progress/load-weak-topics";
import { findNoteMatches, loadSuggestionHistory } from "@/lib/notes/notes";
import { isNewSuggestion, parseSuggestion } from "@/lib/notes/suggestion";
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

  // The spending guard: when the monthly or daily budget is used up (or Claude is switched off) the tutor rests.
  if ((await checkClaudeBudget()) !== "ok") return errorResponse("resting", 503);

  const { data: profile } = await supabase.from("profiles").select("level").eq("id", user.id).maybeSingle();
  const level = profile?.level ?? "A1";
  // Grammar Guide notes close to this message: the tutor may point to one of them (PRD 6.1).
  const noteMatches = await findNoteMatches(supabase, message);
  // The two topics the learner finds hardest steer the tutor's examples (PRD section 6). A failure only means no line.
  const weakTopics = await loadWeakTopics(supabase)
    .then((weak) => weak.slice(0, TUTOR_WEAK_TOPICS).map((entry) => entry.topic))
    .catch((error) => {
      logger.error("weak topics failed", { type: String(error) });
      return [];
    });
  logger.info("weak topics for the tutor", { topics: weakTopics });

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

  // Tagging the question's topic (PRD 6.2) starts only once the reply is finished and sent, so it can never delay
  // or break the chat. The stream decides whether to tag; `after` runs it once the response has gone out.
  let decideTagging: (shouldTag: boolean) => void = () => undefined;
  const taggingDecision = new Promise<boolean>((resolve) => {
    decideTagging = resolve;
  });
  after(async () => {
    if (!(await taggingDecision)) return;
    try {
      if ((await checkClaudeBudget()) !== "ok") return;
      const topic = await tagChatTopic({ message, level });
      if (!topic) return;
      const { error } = await supabase.from("chat_topic_events").insert({ user_id: user.id, topic });
      if (error) logger.error("chat topic save failed", { code: error.code });
    } catch (error) {
      // Only the error is logged, never the learner's message.
      logger.error("chat topic tagging failed", { type: String(error) }, { error, userId: user.id });
    }
  });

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
        let rawSuggestion: unknown = null;

        for await (const event of streamTutorReply({ level, history, noteMatches, weakTopics, signal: request.signal })) {
          if (event.type === "text") {
            const visible = gate.push(event.text);
            if (visible) {
              reply += visible;
              send({ type: "delta", text: visible });
            }
          } else if (event.type === "suggestion") {
            rawSuggestion = event.input;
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

        // The tutor's suggestion is checked before anything is stored or shown; a bad one is dropped.
        let suggestion = rawSuggestion === null ? null : parseSuggestion(rawSuggestion, noteMatches);
        if (rawSuggestion !== null && !suggestion) logger.warn("tutor note suggestion rejected");
        // Not offered again: a note the learner already has, or one they were already offered in this chat.
        if (suggestion && !isNewSuggestion(suggestion, await loadSuggestionHistory(supabase, conversationId))) {
          logger.info("tutor note suggestion skipped: already known");
          suggestion = null;
        }

        const { data: stored } = await supabase
          .from("chat_messages")
          .insert({
            user_id: user.id,
            conversation_id: conversationId,
            role: "assistant",
            content: reply,
            suggested_note: suggestion,
          })
          .select("id")
          .single();
        send({
          type: "done",
          offTopic: false,
          // Without a stored reply there is nothing for Save to point at, so no card is offered.
          ...(stored && suggestion ? { messageId: stored.id as string, suggestion } : {}),
        });
        decideTagging(true);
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
        // Declined, refused and failed turns are not tagged (a no-op once a turn has asked for it).
        decideTagging(false);
        controller.close();
      }
    },
  });

  return new Response(body, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" },
  });
}
