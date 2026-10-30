import type { Action, Board, Place, Spot, Tone } from '../content/board-schema';
import { GRID_H, GRID_W } from '../content/board-schema';
import {
  MARK_MS, arrowPath, boxPath, circlePath, dotPath, splitPath, strikePath, underlinePath,
} from './draw';
import { PROPS, type PropDef, type PropName, type Rect } from './props';

/** Turns a board script into things on a 600 x 400 grid, each with the action that makes it appear. Pure: no DOM, no React. */

export type Sizes = Record<string, { w: number; h: number }>; // measured text boxes, in grid units
export type Anchored = Rect & { top?: number; inside?: Rect; face?: Rect }; // absolute grid positions

export type BoardItem = {
  id: string;
  kind: 'text' | 'pill' | 'prop' | 'label';
  text?: string;
  article?: 'der' | 'die' | 'das';
  name?: PropName;
  tone: Tone;
  lang?: 'de' | 'en';
  size: number;
  w: number;
  h: number;
  appears: number; // flat action index
  removed?: number;
  /** After action `from` has run (applied count > from), the item sits at x, y. */
  pos: { from: number; x: number; y: number; arc?: boolean }[];
  /** Extra wait before it appears inside its action (a replacement waits for the strike). */
  lag: number;
};

export type BoardMark = {
  id: string;
  kind: 'underline' | 'circle' | 'box' | 'strike' | 'arrow' | 'split' | 'dot' | 'motion';
  d: string;
  tone: Tone;
  filled?: boolean;
  appears: number;
  removed?: number;
};

export type Compiled = {
  items: BoardItem[];
  marks: BoardMark[];
  actions: Action[];
  moveStart: number[]; // flat index of the first action in each board move
  delay: number[]; // ms from the start of its move to the start of each action
  duration: number[];
};

const FALLBACK_CHAR = 0.4; // Caveat Bold measures about 0.37 of its size per character; a little over, so estimates err on the safe side
export const estimateSize = (text: string, size: number) => ({ w: Math.max(size * 0.5, text.length * size * FALLBACK_CHAR), h: size * 1.15 });
const PILL = { w: 46, h: 26 };

export const itemRectAt = (item: BoardItem, applied: number): Rect => {
  let at = item.pos[0];
  for (const p of item.pos) if (applied > p.from) at = p;
  return { x: at.x, y: at.y, w: item.w, h: item.h };
};

function anchoredAt(item: BoardItem, applied: number): Anchored {
  const r = itemRectAt(item, applied);
  if (item.kind !== 'prop' || !item.name) return r;
  const def: PropDef = PROPS[item.name];
  return {
    ...r,
    top: def.top === undefined ? undefined : r.y + def.top,
    inside: def.inside && { x: r.x + def.inside.x, y: r.y + def.inside.y, w: def.inside.w, h: def.inside.h },
    face: def.face && { x: r.x + def.face.x, y: r.y + def.face.y, w: def.face.w, h: def.face.h },
  };
}

/** A prop's top-left corner for a spot relative to one target (two for "between"). Exported for tests. */
export function placeSpot(spot: Spot, def: Pick<PropDef, 'w' | 'h'>, targets: Anchored[]): [number, number] {
  const t = targets[0];
  const floor = t.y + t.h;
  const cx = t.x + t.w / 2;
  switch (spot) {
    case 'on': return [cx - def.w / 2, (t.top ?? t.y) - def.h];
    case 'under': return [cx - def.w / 2, floor - def.h - 2];
    case 'next': return [t.x + t.w + 14, floor - def.h];
    case 'in': { const i = t.inside ?? t; return [i.x + i.w / 2 - def.w / 2, i.y + i.h - def.h - 2]; }
    case 'front': return [cx - def.w / 2 + 12, floor - def.h + 12];
    case 'behind': return [cx - def.w / 2 - 14, floor - def.h - 14];
    case 'between': { const u = targets[1] ?? t; return [(cx + u.x + u.w / 2) / 2 - def.w / 2, floor - def.h]; }
    case 'at': { const f = t.face ?? t; return [f.x + f.w / 2 - def.w / 2, f.y + f.h / 2 - def.h / 2]; }
    case 'above': return [cx - def.w / 2, t.y - def.h - 10];
  }
}

/** Where a written item goes. Exported for tests. */
export function placeAt(place: Place, rectOf: (id: string) => Rect | undefined): [number, number] | undefined {
  if (Array.isArray(place)) return place;
  if ('after' in place) {
    const r = rectOf(place.after);
    return r && [r.x + r.w + (place.gap ?? 6), r.y + (place.dy ?? 0)];
  }
  const r = rectOf(place.below);
  return r && [r.x + (place.dx ?? 0), r.y + r.h + (place.gap ?? 4)];
}

const writeMs = (text: string) => Math.min(1100, Math.max(320, text.length * 70));
const actionMs = (a: Action): number => {
  switch (a.do) {
    case 'write': return writeMs(a.text);
    case 'replace': return MARK_MS.strike + writeMs(a.text);
    case 'pill': return 400;
    case 'prop': return 650;
    case 'move': return 750;
    case 'clear': return 0;
    case 'underline': case 'circle': case 'box': case 'strike': case 'arrow': case 'split': case 'dot': case 'motion': return MARK_MS[a.do];
  }
};

export function compileBoard(board: Board, sizes: Sizes = {}): Compiled {
  const actions: Action[] = [];
  const moveStart: number[] = [];
  for (const move of board.moves) {
    moveStart.push(actions.length);
    actions.push(...move.draw);
  }

  const items = new Map<string, BoardItem>();
  const marks: BoardMark[] = [];
  const rectOf = (i: number) => (id: string): Rect | undefined => {
    const it = items.get(id);
    return it && itemRectAt(it, i + 1);
  };

  actions.forEach((a, i) => {
    const mark = (kind: BoardMark['kind'], d: string, tone: Tone, extra: Partial<BoardMark> = {}) => {
      marks.push({ id: ('id' in a && a.id) || `m${i}`, kind, d, tone, appears: i, ...extra });
    };
    const addText = (id: string, text: string, kind: BoardItem['kind'], at: [number, number], size: number, tone: Tone, lang?: 'de' | 'en', lag = 0) => {
      const m = sizes[id] ?? estimateSize(text, size);
      items.set(id, { id, kind, text, tone, lang, size, w: m.w, h: m.h, appears: i, pos: [{ from: i - 1, x: at[0], y: at[1] }], lag });
    };
    switch (a.do) {
      case 'write': {
        const at = placeAt(a.at, rectOf(i - 1));
        if (at) addText(a.id, a.text, 'text', at, a.size ?? 44, a.tone ?? 'ink', a.lang);
        break;
      }
      case 'pill': {
        const at = placeAt(a.at, rectOf(i - 1));
        if (at) {
          const m = sizes[a.id] ?? PILL;
          items.set(a.id, { id: a.id, kind: 'pill', article: a.article, tone: 'ink', size: 26, w: m.w, h: m.h, appears: i, pos: [{ from: i - 1, x: at[0], y: at[1] }], lag: 0 });
        }
        break;
      }
      case 'prop': {
        const def = PROPS[a.name];
        const at = a.at
          ? placeAt(a.at, rectOf(i - 1))
          : a.on && a.spot
            ? (() => {
                const ids = typeof a.on === 'string' ? [a.on] : a.on;
                const t = ids.map((id) => items.get(id)).filter((x): x is BoardItem => !!x).map((x) => anchoredAt(x, i));
                return t.length ? placeSpot(a.spot, def, t) : undefined;
              })()
            : undefined;
        if (at) items.set(a.id, { id: a.id, kind: 'prop', name: a.name, tone: 'ink', size: 0, w: def.w, h: def.h, appears: i, pos: [{ from: i - 1, x: at[0], y: at[1] }], lag: 0 });
        break;
      }
      case 'move': {
        const it = items.get(a.id);
        const to = typeof a.to === 'string' ? (() => { const r = rectOf(i)(a.to as string); return r && ([r.x, r.y] as [number, number]); })() : a.to;
        if (it && to) it.pos.push({ from: i, x: to[0], y: to[1], arc: a.path !== 'straight' });
        break;
      }
      case 'underline': case 'circle': case 'box': case 'strike': case 'dot': case 'split': {
        const key = a.do === 'split' ? a.after : a.target;
        const r = rectOf(i)(key);
        if (!r) break;
        const seed = `${a.do}${key}`;
        const d = a.do === 'underline' ? underlinePath(r, seed) : a.do === 'circle' ? circlePath(r, seed) : a.do === 'box' ? boxPath(r, seed)
          : a.do === 'strike' ? strikePath(r, seed) : a.do === 'dot' ? dotPath(r) : splitPath(r, seed);
        const tone = a.tone ?? (a.do === 'box' ? 'muted' : a.do === 'strike' ? 'ink' : 'accent');
        mark(a.do, d, tone, { filled: a.do === 'dot' });
        break;
      }
      case 'arrow': case 'motion': {
        const f = rectOf(i)(a.from);
        const t = rectOf(i)(a.to);
        if (!f || !t) break;
        const { d, mid } = arrowPath(f, t, a.do === 'arrow' ? !!a.curve : true, `${a.do}${a.from}${a.to}`);
        mark(a.do, d, a.tone ?? (a.do === 'arrow' ? 'ink' : 'accent'));
        if (a.do === 'arrow' && a.label) {
          const size = 30;
          const own = estimateSize(a.label, size);
          const id = `${('id' in a && a.id) || `m${i}`}.label`;
          addText(id, a.label, 'label', [mid[0] - own.w / 2, mid[1] - own.h - 4], size, 'muted', 'en', MARK_MS.arrow);
        }
        break;
      }
      case 'replace': {
        const r = rectOf(i)(a.target);
        if (!r) break;
        mark('strike', strikePath(r, `replace${a.target}`), 'ink');
        addText(a.id ?? `${a.target}.new`, a.text, 'text', [r.x, r.y - r.h * 0.85], items.get(a.target)?.size ?? 44, 'accent', a.lang, MARK_MS.strike);
        break;
      }
      case 'clear': {
        const all = !a.ids;
        for (const it of items.values()) if ((all || a.ids!.includes(it.id)) && it.removed === undefined) it.removed = i;
        for (const m of marks) if ((all || a.ids!.includes(m.id)) && m.removed === undefined) m.removed = i;
        break;
      }
    }
  });

  // Timing: actions in a move run one after another with a short pause, squeezed to fit about 2.5 s.
  const delay: number[] = [];
  const duration: number[] = [];
  board.moves.forEach((move, m) => {
    const raw = move.draw.map(actionMs);
    const total = raw.reduce((s, ms) => s + ms + 140, 0);
    const k = total > 2500 ? 2500 / total : 1;
    let at = 0;
    raw.forEach((ms, j) => {
      delay[moveStart[m] + j] = Math.round(at);
      duration[moveStart[m] + j] = Math.round(ms * k);
      at += (ms + 140) * k;
    });
  });

  return { items: [...items.values()], marks, actions, moveStart, delay, duration };
}

/** Everything that is on the board once `applied` actions have run. */
export const isShown = (x: { appears: number; removed?: number }, applied: number) => x.appears < applied && (x.removed === undefined || x.removed >= applied);

export { GRID_H, GRID_W };
export type { PropDef };
