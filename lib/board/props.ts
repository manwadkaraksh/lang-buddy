/**
 * The line-drawn objects a board can place. Each is a few strokes in its own small coordinate box (w x h grid units),
 * drawn later with a seeded wobble so it looks pen-drawn. `top` is where things can sit on it, `inside` is the space in it,
 * `face` is the surface of a wall. Pure data: the validator and tests use it without React.
 */
export type Stroke = { pts: number[]; closed?: boolean } | { ellipse: [number, number, number, number] };
export type Rect = { x: number; y: number; w: number; h: number };
export type PropDef = { w: number; h: number; strokes: Stroke[]; top?: number; inside?: Rect; face?: Rect };

const poly = (pts: number[], closed = false): Stroke => ({ pts, closed });
const oval = (cx: number, cy: number, rx: number, ry: number): Stroke => ({ ellipse: [cx, cy, rx, ry] });

export const PROPS = {
  table: { w: 120, h: 90, top: 8, strokes: [poly([0, 8, 120, 8, 120, 20, 0, 20], true), poly([10, 20, 10, 90]), poly([110, 20, 110, 90])] },
  chair: { w: 70, h: 100, top: 55, strokes: [poly([14, 5, 14, 55]), poly([10, 55, 60, 55]), poly([14, 55, 14, 100]), poly([56, 55, 56, 100])] },
  box: { w: 90, h: 70, top: 18, inside: { x: 10, y: 24, w: 70, h: 40 }, strokes: [poly([0, 18, 90, 18, 90, 70, 0, 70], true), poly([0, 18, 12, 4, 78, 4, 90, 18])] },
  ball: { w: 44, h: 44, strokes: [oval(22, 22, 20, 20), poly([6, 14, 22, 22, 38, 14])] },
  cup: { w: 52, h: 50, top: 6, strokes: [poly([4, 6, 36, 6, 32, 46, 8, 46], true), poly([36, 14, 46, 18, 46, 30, 34, 34])] },
  book: { w: 70, h: 42, top: 8, strokes: [poly([6, 8, 70, 8, 64, 26, 0, 26], true), poly([0, 26, 64, 26, 64, 40, 0, 40], true), poly([4, 33, 60, 33])] },
  lamp: { w: 60, h: 100, strokes: [poly([14, 6, 46, 6, 56, 40, 4, 40], true), poly([30, 40, 30, 90]), poly([14, 94, 46, 94])] },
  picture: { w: 80, h: 64, strokes: [poly([0, 0, 80, 0, 80, 64, 0, 64], true), poly([8, 8, 72, 8, 72, 56, 8, 56], true), poly([12, 50, 30, 28, 44, 44, 54, 34, 68, 50])] },
  wall: { w: 140, h: 110, face: { x: 0, y: 0, w: 140, h: 110 }, strokes: [poly([0, 0, 140, 0, 140, 110, 0, 110], true), poly([0, 36, 140, 36]), poly([0, 72, 140, 72])] },
  shelf: { w: 120, h: 56, top: 30, strokes: [poly([0, 30, 120, 30, 120, 38, 0, 38], true), poly([10, 38, 10, 56]), poly([110, 38, 110, 56])] },
  house: { w: 110, h: 100, top: 6, inside: { x: 16, y: 50, w: 78, h: 44 }, strokes: [poly([10, 44, 100, 44, 100, 98, 10, 98], true), poly([2, 46, 55, 6, 108, 46]), poly([46, 66, 64, 66, 64, 98, 46, 98], true)] },
  door: { w: 60, h: 110, strokes: [poly([4, 2, 56, 2, 56, 110, 4, 110], true), poly([12, 10, 48, 10, 48, 50, 12, 50], true), oval(46, 64, 3, 3)] },
  person: { w: 50, h: 100, strokes: [oval(25, 12, 10, 10), poly([25, 22, 25, 62]), poly([8, 38, 25, 32, 42, 38]), poly([12, 98, 25, 62, 38, 98])] },
  car: { w: 120, h: 60, strokes: [poly([2, 40, 2, 28, 26, 24, 40, 6, 80, 6, 96, 24, 118, 28, 118, 40, 2, 40]), oval(28, 44, 10, 10), oval(92, 44, 10, 10)] },
  clock: { w: 80, h: 80, strokes: [oval(40, 40, 36, 36), poly([40, 40, 40, 16]), poly([40, 40, 58, 48]), poly([40, 8, 40, 13]), poly([72, 40, 67, 40]), poly([40, 72, 40, 67]), poly([8, 40, 13, 40])] },
  // The face at 12:30 (hour hand just past twelve, minute hand pointing down), for "halb".
  'clock-half': { w: 80, h: 80, strokes: [oval(40, 40, 36, 36), poly([40, 40, 45, 22]), poly([40, 40, 40, 66]), poly([40, 8, 40, 13]), poly([72, 40, 67, 40]), poly([40, 72, 40, 67]), poly([8, 40, 13, 40])] },
} satisfies Record<string, PropDef>;

export type PropName = keyof typeof PROPS;
export const PROP_NAMES = Object.keys(PROPS) as [PropName, ...PropName[]];
