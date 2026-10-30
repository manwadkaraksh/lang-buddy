import { z } from 'zod';
import { PROP_NAMES } from '../board/props';

// The board: a whiteboard script that sits beside a walkthrough's moves. Positions are on a fixed 600 x 400 grid, never pixels.
export const GRID_W = 600;
export const GRID_H = 400;

const BoardId = z.string().regex(/^[a-z0-9][a-z0-9._~-]*$/).max(40);
const Num = z.number().finite();
const Point = z.tuple([Num, Num]);
// A place: a grid point, or just right of / just below another item (measured, so the writer never guesses a width).
export const Place = z.union([
  Point,
  z.object({ after: BoardId, gap: Num.optional(), dy: Num.optional() }).strict(),
  z.object({ below: BoardId, gap: Num.optional(), dx: Num.optional() }).strict(),
]);
export const Tone = z.enum(['ink', 'accent', 'muted']);
export const Spot = z.enum(['on', 'under', 'next', 'in', 'front', 'behind', 'between', 'at', 'above']);
export const Article = z.enum(['der', 'die', 'das']);
const Mark = { id: BoardId.optional(), tone: Tone.optional() };

export const Action = z.discriminatedUnion('do', [
  z.object({ do: z.literal('write'), id: BoardId, text: z.string().min(1), at: Place, size: Num.min(16).max(90).optional(), tone: Tone.optional(), lang: z.enum(['de', 'en']).optional() }),
  z.object({ do: z.literal('underline'), target: BoardId, ...Mark }),
  z.object({ do: z.literal('circle'), target: BoardId, ...Mark }),
  z.object({ do: z.literal('box'), target: BoardId, ...Mark }),
  z.object({ do: z.literal('strike'), target: BoardId, ...Mark }),
  z.object({ do: z.literal('arrow'), from: BoardId, to: BoardId, curve: z.boolean().optional(), label: z.string().optional(), ...Mark }),
  z.object({ do: z.literal('move'), id: BoardId, to: z.union([BoardId, Point]), path: z.enum(['straight', 'arc']).optional() }),
  z.object({ do: z.literal('split'), after: BoardId, ...Mark }),
  z.object({ do: z.literal('replace'), target: BoardId, text: z.string().min(1), id: BoardId.optional(), lang: z.enum(['de', 'en']).optional() }),
  z.object({ do: z.literal('pill'), id: BoardId, article: Article, at: Place }),
  z.object({ do: z.literal('prop'), id: BoardId, name: z.enum(PROP_NAMES), at: Place.optional(), on: z.union([BoardId, z.tuple([BoardId, BoardId])]).optional(), spot: Spot.optional() })
    .refine((a) => !!a.at || (!!a.on && !!a.spot), { message: 'a prop needs "at", or "on" and "spot"' }),
  // A dot says "here, still" (wo); a motion path says "going" (wohin, woher). The shape carries the meaning, never the colour.
  z.object({ do: z.literal('dot'), target: BoardId, ...Mark }),
  z.object({ do: z.literal('motion'), from: BoardId, to: BoardId, ...Mark }),
  z.object({ do: z.literal('clear'), ids: z.array(BoardId).optional() }),
]);

export const Board = z.object({
  // `at` names the walkthrough move this drawing belongs to; moves without an entry draw nothing new.
  moves: z.array(z.object({ at: z.string(), draw: z.array(Action).min(1) })).min(1).max(8),
});

export type Action = z.infer<typeof Action>;
export type Board = z.infer<typeof Board>;
export type Place = z.infer<typeof Place>;
export type Tone = z.infer<typeof Tone>;
export type Spot = z.infer<typeof Spot>;
