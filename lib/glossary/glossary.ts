import { z } from "zod";
import raw from "@/content/glossary.json";
import type { Step } from "@/lib/content/schema";

// Plain-English help for grammar words in lesson explanations (PRD 8.12). The wording lives in content/glossary.json.

export const GlossaryTerm = z.object({
  id: z.string().regex(/^[a-z]+$/),
  label: z.string(),
  caseSensitive: z.boolean().optional(),
  /** The English words that turn into the term in lesson text. Longest ones are tried first. */
  matches: z.array(z.string().min(1)).min(1),
  meaning: z.string(),
  example: z.object({ de: z.string(), en: z.string() }),
});
export type GlossaryTerm = z.infer<typeof GlossaryTerm>;

export const GLOSSARY: GlossaryTerm[] = z.object({ terms: z.array(GlossaryTerm) }).parse(raw).terms;
const BY_ID = new Map(GLOSSARY.map((term) => [term.id, term]));
export const termById = (id: string): GlossaryTerm | undefined => BY_ID.get(id);

/** A piece of text: plain, or a glossary term to show as a button. */
export type Segment = { text: string; termId?: string };

type Hit = { start: number; end: number; termId: string };

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** One pass over the text for every term at once, longest match first, whole words only. */
const PATTERN = (() => {
  const entries = GLOSSARY.flatMap((term) => term.matches.map((match) => ({ match, termId: term.id, caseSensitive: term.caseSensitive === true })));
  entries.sort((a, b) => b.match.length - a.match.length);
  return {
    entries,
    regex: new RegExp(`(?<![\\p{L}\\p{N}-])(${entries.map((e) => escape(e.match)).join("|")})(?![\\p{L}\\p{N}-])`, "giu"),
  };
})();

function findHits(text: string): Hit[] {
  const hits: Hit[] = [];
  for (const found of text.matchAll(PATTERN.regex)) {
    const word = found[0];
    const entry = PATTERN.entries.find((e) => (e.caseSensitive ? e.match === word : e.match.toLowerCase() === word.toLowerCase()));
    if (entry) hits.push({ start: found.index!, end: found.index! + word.length, termId: entry.termId });
  }
  return hits;
}

export type TextBlock = { key: string; text: string };

/**
 * Decides which words in a step's explanation text become terms: each term only the first time it appears in the step
 * (in reading order), and never a term in `skip` (already learned, or shown often enough). Returns the pieces for each block.
 */
export function assignTerms(blocks: TextBlock[], skip: ReadonlySet<string> = new Set()): Map<string, Segment[]> {
  const claimed = new Set<string>(skip);
  const result = new Map<string, Segment[]>();
  for (const block of blocks) {
    const chosen = findHits(block.text).filter((hit) => {
      if (claimed.has(hit.termId)) return false;
      claimed.add(hit.termId);
      return true;
    });
    const segments: Segment[] = [];
    let at = 0;
    for (const hit of chosen) {
      if (hit.start > at) segments.push({ text: block.text.slice(at, hit.start) });
      segments.push({ text: block.text.slice(hit.start, hit.end), termId: hit.termId });
      at = hit.end;
    }
    if (at < block.text.length) segments.push({ text: block.text.slice(at) });
    result.set(block.key, segments);
  }
  return result;
}

/**
 * The explanation text of a step, in the order it is shown. Only English prose: German text, quiz questions and text inside
 * buttons (flip cards, the title of a watch-out) are left out, and table headers keep their label style.
 */
export function stepTextBlocks(step: Step): TextBlock[] {
  const blocks: TextBlock[] = [];
  const add = (key: string, text: string | undefined) => {
    if (text) blocks.push({ key, text });
  };
  if (step.type === "dialogue") add("caption", step.caption);
  if (step.type === "fact") add("text", step.text);
  if (step.type === "walkthrough") {
    step.moves.forEach((move) => {
      if (move.kind === "step") {
        add(`move:${move.id}:answer`, move.answer);
        add(`move:${move.id}:why`, move.why);
      } else add(`move:${move.id}:explain`, move.explain);
    });
  }
  if (step.type === "mistakes") step.items.forEach((item) => add(`fix:${item.id}`, item.fix));
  if (step.type === "exercise") add("intro", step.intro);
  if (step.type === "yourTurn") {
    add("task", step.task);
    step.points.forEach((point, index) => add(`point:${index}`, point));
    add("tip", step.tip);
  }
  if (step.type === "explore") {
    add("intro", step.intro);
    const body = step.body;
    if (body.widget === "items") body.items.forEach((item) => add(`item:${item.id}`, item.detail));
    if (body.widget === "map") body.pins.forEach((pin) => add(`pin:${pin.id}`, pin.detail));
    if (body.widget === "table") {
      body.rows.forEach((row, r) =>
        row.forEach((cell, c) => {
          if (!body.deColumns.includes(c)) add(`cell:${r}:${c}`, cell);
        }),
      );
    }
    add("fact", step.fact);
  }
  return blocks;
}
