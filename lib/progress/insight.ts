import { topicName } from "@/lib/notes/config";
import type { WeakTopic } from "@/lib/progress/weak-topics";

/** "Word order" reads better as "word order" inside a sentence; the other topic names are fine in lowercase too. */
const inSentence = (topic: string) => topicName(topic).toLowerCase();

/**
 * One kind sentence about a weak topic (PRD 6.2 tone): says what happened, offers practice, never says "you keep
 * getting this wrong". Shared by Practice, Today and Progress.
 */
export function weakTopicInsight(weak: WeakTopic): string {
  const topic = inSentence(weak.topic);
  const days = `${weak.chatDays} days`;
  if (weak.source === "chat") return `You've asked about ${topic} on ${days} lately. Want a short practice on that?`;
  const missed = `You missed ${weak.mistakes} of ${weak.attempts} recent answers on ${topic}`;
  if (weak.source === "both") return `${missed} and asked about it on ${days}. A short round could help.`;
  return `${missed}. A short round could help.`;
}
