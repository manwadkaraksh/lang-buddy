"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArticlePill } from "@/components/ArticlePill";
import type { BoardPlayback } from "@/hooks/use-board-playback";
import { compileBoard, isShown, itemRectAt, type BoardItem, type Compiled, type Sizes } from "@/lib/board/layout";
import { GRID_H, GRID_W, type Board as BoardData } from "@/lib/content/board-schema";
import { cn } from "@/lib/utils";
import { PropArt } from "./PropArt";

const pct = (value: number, of: number) => `${(value / of) * 100}%`;
const tone = (name: string) => `lb-tone-${name}`;

/** How long the "Tap to finish" hint stays: the live move's last action plus a moment. */
function liveLength(compiled: Compiled, move: number): number {
  const from = compiled.moveStart[move];
  const to = compiled.moveStart[move + 1] ?? compiled.actions.length;
  let end = 0;
  for (let i = from; i < to; i++) end = Math.max(end, compiled.delay[i] + compiled.duration[i]);
  return end + 400;
}

/**
 * Draws a board script on a whiteboard card. `upto` board moves are in force; the playback decides which one animates.
 * The drawing is decoration (aria-hidden): every explanation also sits in the walkthrough's own text.
 */
export function Board({ board, upto, playback, label = "Board" }: { board: BoardData; upto: number; playback: BoardPlayback; label?: string }) {
  const [sizes, setSizes] = useState<Sizes>({});
  const root = useRef<HTMLButtonElement>(null);
  const compiled = useMemo(() => compileBoard(board, sizes), [board, sizes]);

  // Text is measured once the handwriting font is in (grid units, so the result is the same at every card width).
  useEffect(() => {
    let cancelled = false;
    const measure = () => {
      const el = root.current;
      if (cancelled || !el || el.clientWidth === 0) return;
      const k = GRID_W / el.clientWidth;
      const next: Sizes = {};
      el.querySelectorAll<HTMLElement>("[data-bid]").forEach((node) => {
        next[node.dataset.bid!] = { w: node.offsetWidth * k, h: node.offsetHeight * k };
      });
      setSizes((old) => {
        const same = Object.keys(next).every((id) => old[id] && Math.abs(old[id].w - next[id].w) < 0.5 && Math.abs(old[id].h - next[id].h) < 0.5);
        return same ? old : next;
      });
    };
    measure();
    void document.fonts?.ready.then(measure);
    return () => {
      cancelled = true;
    };
  }, [board]);

  const total = compiled.actions.length;
  const endOf = (move: number) => compiled.moveStart[move + 1] ?? total;
  const applied = playback.showAll ? total : upto <= 0 ? 0 : endOf(Math.min(upto, board.moves.length) - 1);
  const live = playback.live;
  const liveFrom = live === null ? Infinity : compiled.moveStart[live];
  const liveTo = live === null ? -Infinity : endOf(live);
  const isLive = (action: number) => action >= liveFrom && action < liveTo;
  const anim = (action: number, extra = 0): CSSProperties =>
    ({ "--d": `${compiled.duration[action]}ms`, "--w": `${compiled.delay[action] + extra}ms` }) as CSSProperties;

  function renderItem(item: BoardItem) {
    const shown = isShown(item, applied);
    const rect = itemRectAt(item, applied);
    const moved = item.pos.find((p, index) => index > 0 && isLive(p.from) && p.from < applied);
    const before = moved ? item.pos[item.pos.indexOf(moved) - 1] : undefined;
    const appearing = isLive(item.appears);
    const wrapper: CSSProperties = { left: pct(rect.x, GRID_W), top: pct(rect.y, GRID_H) };
    if (moved && before) {
      Object.assign(wrapper, anim(moved.from), { "--dx": before.x - moved.x, "--dy": before.y - moved.y, "--lift": moved.arc ? 8 : 0 });
    }
    const inner: CSSProperties = appearing ? anim(item.appears, item.lag) : {};

    let body;
    if (item.kind === "prop" && item.name) {
      body = <PropArt name={item.name} className="lb-tone-ink" draw={appearing ? { delay: compiled.delay[item.appears], ms: compiled.duration[item.appears] } : undefined} />;
    } else if (item.kind === "pill" && item.article) {
      body = <ArticlePill article={item.article} />;
    } else {
      body = item.text;
    }
    const isProp = item.kind === "prop";
    return (
      <span
        key={item.id}
        data-bid={isProp ? undefined : item.id}
        className={cn("lb-board-item", !shown && "lb-hidden", moved && "lb-a-move")}
        style={{ ...wrapper, ...(isProp ? { width: pct(item.w, GRID_W) } : {}) }}
      >
        <span
          lang={item.lang}
          className={cn(
            "block",
            !isProp && item.kind !== "pill" && cn("lb-board-hand", tone(item.tone), item.tone === "muted" && "is-muted", appearing && "lb-a-write"),
            item.kind === "pill" && appearing && "lb-a-fade",
          )}
          style={{ ...inner, ...(item.size ? { fontSize: `calc(${item.size} * 100cqw / ${GRID_W})` } : {}) }}
        >
          {body}
        </span>
      </span>
    );
  }

  return (
    <button
      ref={root}
      type="button"
      onClick={playback.finish}
      aria-label={`${label}. Press to finish the drawing.`}
      className="lb-board focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <span key={playback.replayKey} aria-hidden className="absolute inset-0 block">
        {compiled.items.map(renderItem)}
        <svg className="lb-board-layer" viewBox={`0 0 ${GRID_W} ${GRID_H}`} preserveAspectRatio="none">
          {compiled.marks.map((mark, index) => {
            if (!isShown(mark, applied)) return null;
            const appearing = isLive(mark.appears);
            const fades = mark.kind === "dot" || mark.kind === "motion";
            return (
              <g key={`${mark.id}-${index}`} className={tone(mark.tone)}>
                <path
                  d={mark.d}
                  pathLength={1}
                  className={cn(`is-${mark.tone}`, mark.filled && "is-filled", mark.kind === "motion" && "is-dashed", appearing && (fades ? "lb-a-fade" : "lb-a-draw"))}
                  style={appearing ? anim(mark.appears) : undefined}
                />
              </g>
            );
          })}
        </svg>
        {live !== null && <span className="lb-board-hint lb-a-hint" style={{ "--d": `${liveLength(compiled, live)}ms` } as CSSProperties}>Tap to finish</span>}
      </span>
    </button>
  );
}
