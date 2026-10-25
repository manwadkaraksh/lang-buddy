import Anthropic from "@anthropic-ai/sdk";
import { getAnthropic } from "@/lib/ai/client";
import { TUTOR_MODEL } from "@/lib/ai/models";
import { buildTutorSystemPrompt } from "@/lib/ai/prompts";
import { SUGGEST_NOTE_TOOL } from "@/lib/ai/suggest-note";
import type { NoteTopic } from "@/lib/notes/config";
import type { NoteMatch } from "@/lib/notes/suggestion";
import { logClaudeUsage } from "@/lib/logger";

export type TutorEvent =
  | { type: "text"; text: string }
  /** The raw input of a suggest_note call. It is unchecked: the route validates it. */
  | { type: "suggestion"; input: unknown }
  | { type: "end"; stopReason: string | null };

/**
 * Streams the tutor's reply to the given history (oldest first, ending with the learner's message).
 * Yields text pieces as they arrive, then the suggest_note input if the tutor made a call, then one "end" event.
 *
 * - Effort "low" keeps the tutor quick and cheap for chat.
 * - The suggest_note tool is offered with no tool_choice (automatic): forced tool use is not supported on
 *   this model. The server never answers the call; the turn simply ends with stop reason "tool_use".
 * - fallbacks "default": if a safety classifier wrongly declines, the API retries on
 *   a substitute model in the same call.
 */
export async function* streamTutorReply(params: {
  level: string;
  history: Anthropic.Beta.BetaMessageParam[];
  noteMatches?: NoteMatch[];
  /** The learner's top weak topics (PRD section 6); empty or missing for a new learner. */
  weakTopics?: NoteTopic[];
  signal?: AbortSignal;
}): AsyncGenerator<TutorEvent> {
  const stream = getAnthropic().beta.messages.stream(
    {
      model: TUTOR_MODEL,
      max_tokens: 2000,
      system: buildTutorSystemPrompt(params.level, params.noteMatches, params.weakTopics),
      messages: params.history,
      tools: [SUGGEST_NOTE_TOOL],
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
  await logClaudeUsage("tutor", final.model, final.usage);
  const call = final.content.find((block) => block.type === "tool_use" && block.name === SUGGEST_NOTE_TOOL.name);
  if (call?.type === "tool_use") yield { type: "suggestion", input: call.input };
  yield { type: "end", stopReason: final.stop_reason };
}
