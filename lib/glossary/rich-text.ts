/**
 * Lesson reading text may use a little structure: a line starting with "- " is a bullet, a new line starts a new paragraph.
 * This turns text already cut into glossary segments (so tappable grammar words survive) into paragraphs and bullet lists.
 */
export type RichPart = { text: string; termId?: string };
export type RichBlock = { kind: "p"; parts: RichPart[] } | { kind: "ul"; items: RichPart[][] };

export function toBlocks(parts: RichPart[]): RichBlock[] {
  const lines: RichPart[][] = [[]];
  for (const part of parts) {
    part.text.split("\n").forEach((piece, index) => {
      if (index > 0) lines.push([]);
      if (piece) lines[lines.length - 1].push({ ...part, text: piece });
    });
  }
  const blocks: RichBlock[] = [];
  for (const line of lines) {
    if (line.length === 0) continue;
    const first = line[0].text;
    if (/^\s*-\s/.test(first)) {
      const item = [{ ...line[0], text: first.replace(/^\s*-\s+/, "") }, ...line.slice(1)];
      const last = blocks[blocks.length - 1];
      if (last?.kind === "ul") last.items.push(item);
      else blocks.push({ kind: "ul", items: [item] });
    } else {
      blocks.push({ kind: "p", parts: line });
    }
  }
  return blocks;
}
