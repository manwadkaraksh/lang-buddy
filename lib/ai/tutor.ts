import Anthropic from "@anthropic-ai/sdk";
import { getAnthropic } from "@/lib/ai/client";
import { TUTOR_MODEL } from "@/lib/ai/models";
import { buildTutorSystemPrompt } from "@/lib/ai/prompts";
import { logClaudeUsage } from "@/lib/logger";

export type TutorEvent =
  | { type: "text"; text: string }
  | { type: "end"; stopReason: string | null };

/**
 * Streams the tutor's reply to the given history (oldest first, ending with the learner's message).
 * Yields text pieces as they arrive, then one "end" event.
 *
 * - Opus 5.5 always thinks; effort "low" keeps it quick and cheap for chat.
 * - No tool_choice: forced tool use is not supported on this model (the suggest_note
 *   tool arrives with notes in 8.7 and will use "auto").
 * - fallbacks "default": if a safety classifier wrongly declines, the API retries on
 *   a substitute model in the same call.
 */
export async function* streamTutorReply(params: {
  level: string;
  history: Anthropic.Beta.BetaMessageParam[];
  signal?: AbortSignal;
}): AsyncGenerator<TutorEvent> {
  const stream = getAnthropic().beta.messages.stream(
    {
      model: TUTOR_MODEL,
      max_tokens: 2000,
      system: buildTutorSystemPrompt(params.level),
      messages: params.history,
      output_config: { effort: "low" },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    },
    { signal: params.signal },
  );

  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      yield { type: "text", text: event.delta.text };
    }
  }

  const final = await stream.finalMessage();
  logClaudeUsage("tutor", final.model, final.usage);
  yield { type: "end", stopReason: final.stop_reason };
}
