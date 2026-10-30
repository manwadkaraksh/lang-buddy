import type { Rect, Stroke } from './props';

/** Hand-drawn strokes as SVG path data. A seed keeps the wobble identical on every render and every device. */
export type Pt = [number, number];

export function rng(seed: string): () => number {
  let s = 0;
  for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296 - 0.5;
}

const n = (v: number) => v.toFixed(1);

/** Smooth curve through points (quadratic segments between midpoints). */
export function smooth(pts: Pt[]): string {
  if (pts.length < 3) return `M${n(pts[0][0])} ${n(pts[0][1])} L${n(pts[pts.length - 1][0])} ${n(pts[pts.length - 1][1])}`;
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) {
    d += ` Q${n(pts[i][0])} ${n(pts[i][1])} ${n((pts[i][0] + pts[i + 1][0]) / 2)} ${n((pts[i][1] + pts[i + 1][1]) / 2)}`;
  }
  const last = pts[pts.length - 1];
  return `${d} L${n(last[0])} ${n(last[1])}`;
}

export function wobblyLine(a: Pt, b: Pt, seed: string, wobble = 2): string {
  const r = rng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i <= 6; i++) {
    const t = i / 6;
    pts.push([a[0] + (b[0] - a[0]) * t + r() * wobble, a[1] + (b[1] - a[1]) * t + r() * wobble]);
  }
  return smooth(pts);
}

function arrowHead(tip: Pt, angle: number): string {
  const len = 14;
  const a1 = angle + 2.6;
  const a2 = angle - 2.6;
  return ` M${n(tip[0] + Math.cos(a1) * len)} ${n(tip[1] + Math.sin(a1) * len)} L${n(tip[0])} ${n(tip[1])} L${n(tip[0] + Math.cos(a2) * len)} ${n(tip[1] + Math.sin(a2) * len)}`;
}

const center = (r: Rect): Pt => [r.x + r.w / 2, r.y + r.h / 2];

/** Where a line from the middle of `r` toward `toward` leaves the rectangle, pushed out by `pad`. */
export function edgePoint(r: Rect, toward: Pt, pad = 8): Pt {
  const [cx, cy] = center(r);
  const dx = toward[0] - cx;
  const dy = toward[1] - cy;
  if (dx === 0 && dy === 0) return [cx, cy];
  const k = Math.min(dx === 0 ? Infinity : (r.w / 2 + pad) / Math.abs(dx), dy === 0 ? Infinity : (r.h / 2 + pad) / Math.abs(dy));
  return [cx + dx * k, cy + dy * k];
}

/** How long a mark takes to draw, in ms. */
export const MARK_MS = { split: 350, underline: 420, box: 520, circle: 650, strike: 400, arrow: 520, dot: 300, motion: 650 } as const;

export function splitPath(r: Rect, seed: string): string {
  const x = r.x + r.w + 2;
  return wobblyLine([x + 4, r.y + r.h * 0.1], [x - 4, r.y + r.h * 0.95], seed);
}
export function underlinePath(r: Rect, seed: string): string {
  const y = r.y + r.h * 0.98;
  return wobblyLine([r.x - 2, y], [r.x + r.w + 4, y + 2], seed, 2.5);
}
export function strikePath(r: Rect, seed: string): string {
  return wobblyLine([r.x - 4, r.y + r.h * 0.55], [r.x + r.w + 4, r.y + r.h * 0.5], seed, 2.5);
}
export function boxPath(r: Rect, seed: string): string {
  const s = rng(seed);
  const p: Pt[] = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h], [r.x, r.y - 2]];
  return 'M' + p.map((q) => `${n(q[0] + s() * 3)} ${n(q[1] + s() * 3)}`).join(' L');
}
export function circlePath(r: Rect, seed: string): string {
  const s = rng(seed);
  const [cx, cy] = center(r);
  const rx = r.w / 2 + 16;
  const ry = r.h / 2 + 10;
  const pts: Pt[] = [];
  for (let i = 0; i <= 26; i++) {
    const t = -2.4 + (i / 24) * Math.PI * 2;
    const k = 1 + s() * 0.08;
    pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  return smooth(pts);
}
/** A small solid disc: "it is here, and it stays here" (wo). */
export function dotPath(r: Rect): string {
  const [cx, cy] = center(r);
  return ellipsePath(cx, cy, 9, 9, 'dot');
}

export function ellipsePath(cx: number, cy: number, rx: number, ry: number, seed: string): string {
  const s = rng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i <= 18; i++) {
    const t = -Math.PI / 2 + (i / 16) * Math.PI * 2;
    const k = 1 + s() * 0.05;
    pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
  }
  return smooth(pts);
}

/** Straight or curved arrow between two rectangles. Returns the line and its midpoint (for a label). */
export function arrowPath(from: Rect, to: Rect, curve: boolean, seed: string): { d: string; mid: Pt } {
  const a = edgePoint(from, center(to), 10);
  const b = edgePoint(to, center(from), 12);
  if (!curve) {
    return { d: wobblyLine(a, b, seed, 3) + arrowHead(b, Math.atan2(b[1] - a[1], b[0] - a[0])), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] };
  }
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const cx = mx + (-(b[1] - a[1]) / len) * Math.min(60, len * 0.3);
  const cy = my + ((b[0] - a[0]) / len) * Math.min(60, len * 0.3);
  const pts: Pt[] = [];
  for (let i = 0; i <= 16; i++) {
    const u = i / 16;
    pts.push([(1 - u) ** 2 * a[0] + 2 * (1 - u) * u * cx + u * u * b[0], (1 - u) ** 2 * a[1] + 2 * (1 - u) * u * cy + u * u * b[1]]);
  }
  const p = pts[15];
  return { d: smooth(pts) + arrowHead(b, Math.atan2(b[1] - p[1], b[0] - p[0])), mid: [cx / 2 + mx / 2, cy / 2 + my / 2] };
}

/** A prop's strokes in its own box, wobbled. */
export function strokePath(stroke: Stroke, seed: string): string {
  if ('ellipse' in stroke) return ellipsePath(...stroke.ellipse, seed);
  const r = rng(seed);
  const raw = stroke.pts;
  const count = stroke.closed ? raw.length / 2 + 1 : raw.length / 2;
  // One wobbly line per edge, so corners stay sharp.
  let d = '';
  for (let i = 0; i < count - 1; i++) {
    const a = [raw[(i * 2) % raw.length], raw[(i * 2 + 1) % raw.length]] as Pt;
    const b = [raw[((i + 1) * 2) % raw.length], raw[((i + 1) * 2 + 1) % raw.length]] as Pt;
    const seg = wobblyLine([a[0] + r(), a[1] + r()], [b[0] + r(), b[1] + r()], `${seed}${i}`, 1.6);
    d += (d ? ' ' : '') + seg;
  }
  return d;
}
