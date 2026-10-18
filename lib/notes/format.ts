export type FormatKind = "bold" | "italic" | "bullet" | "heading";

export type FormatResult = { text: string; start: number; end: number };

/**
 * The editor's toolbar: applies Markdown to the selected text and says where the selection should be afterwards.
 * - bold and italic wrap the selection (or put the marks around the cursor); pressing again unwraps it.
 * - bullet and heading mark every line the selection touches with "- " or "## "; pressing again removes the mark.
 */
export function applyFormat(text: string, start: number, end: number, kind: FormatKind): FormatResult {
  if (kind === "bold" || kind === "italic") {
    const mark = kind === "bold" ? "**" : "*";
    const before = text.slice(0, start);
    const selected = text.slice(start, end);
    const after = text.slice(end);
    if (before.endsWith(mark) && after.startsWith(mark) && before.length >= mark.length) {
      return {
        text: before.slice(0, -mark.length) + selected + after.slice(mark.length),
        start: start - mark.length,
        end: end - mark.length,
      };
    }
    return { text: before + mark + selected + mark + after, start: start + mark.length, end: end + mark.length };
  }

  const prefix = kind === "bullet" ? "- " : "## ";
  const lineStart = text.lastIndexOf("\n", start - 1) + 1;
  const nextBreak = text.indexOf("\n", end);
  const lineEnd = nextBreak === -1 ? text.length : nextBreak;
  const lines = text.slice(lineStart, lineEnd).split("\n");
  const allMarked = lines.every((line) => line.startsWith(prefix));
  const changed = lines.map((line) => (allMarked ? line.slice(prefix.length) : line.startsWith(prefix) ? line : prefix + line));
  const block = changed.join("\n");
  const delta = block.length - (lineEnd - lineStart);
  return {
    text: text.slice(0, lineStart) + block + text.slice(lineEnd),
    start: Math.max(lineStart, start + (allMarked ? -prefix.length : prefix.length)),
    end: end + delta,
  };
}
