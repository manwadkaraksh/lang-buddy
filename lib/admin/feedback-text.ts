import { MS_PER_DAY } from "@/lib/admin/learners";

// Feedback is stored as one message. The admin page shows it as a bold title and a body, so the first line (or the first sentence of a
// one-line message) becomes the title.

const MAX_TITLE = 90;

export function splitFeedback(message: string): { title: string; body: string } {
  const text = message.replace(/\r\n/g, "\n").trim();
  const newline = text.indexOf("\n");
  const firstLine = newline === -1 ? text : text.slice(0, newline).trim();
  const afterLines = newline === -1 ? "" : text.slice(newline + 1).trim();

  // A short first line is the title, whatever follows is the body.
  if (afterLines || firstLine.length <= MAX_TITLE) {
    return firstLine.length <= MAX_TITLE ? { title: firstLine, body: afterLines } : cut(firstLine, afterLines);
  }
  return cut(firstLine, "");
}

/** Takes the first sentence of a long line as the title, or the first words if there is no sentence end in range. */
function cut(line: string, rest: string): { title: string; body: string } {
  const sentence = /^(.{10,90}?[.!?])(\s|$)/.exec(line);
  if (sentence) return { title: sentence[1], body: [line.slice(sentence[1].length).trim(), rest].filter(Boolean).join("\n\n") };
  const words = line.slice(0, MAX_TITLE + 1);
  const space = words.lastIndexOf(" ");
  const title = `${words.slice(0, space > 30 ? space : MAX_TITLE).trim()}…`;
  return { title, body: [line, rest].filter(Boolean).join("\n\n") };
}

export type FeedbackLike = { kind: "bug" | "idea" | "other"; status: "new" | "seen" | "done"; createdAt: string };

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/** "3 new messages this week: 2 bugs to look at and 1 idea." */
export function feedbackSentence(items: FeedbackLike[], now: Date): string {
  const recent = items.filter((item) => item.status === "new" && now.getTime() - new Date(item.createdAt).getTime() < 7 * MS_PER_DAY);
  if (recent.length === 0) return "No new messages this week.";
  const bugs = recent.filter((item) => item.kind === "bug").length;
  const ideas = recent.filter((item) => item.kind === "idea").length;
  const other = recent.length - bugs - ideas;
  const parts = [
    bugs > 0 ? `${plural(bugs, "bug", "bugs")} to look at` : "",
    ideas > 0 ? plural(ideas, "idea", "ideas") : "",
    other > 0 ? plural(other, "other message", "other messages") : "",
  ].filter(Boolean);
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0];
  return `${plural(recent.length, "new message", "new messages")} this week: ${list}.`;
}
