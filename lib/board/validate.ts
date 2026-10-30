import type { Action, Board, Place } from '../content/board-schema';
import { GRID_H, GRID_W } from '../content/board-schema';
import { compileBoard, itemRectAt } from './layout';

export type BoardProblem = { path: string; message: string };

const SLACK = 12; // text sizes are estimated here, so allow a little give at the edges

/** Rules zod cannot express: references point to something written earlier, ids are unique, everything sits on the grid. */
export function validateBoard(board: Board, moveIds: string[]): BoardProblem[] {
  const problems: BoardProblem[] = [];
  const bad = (path: string, message: string) => problems.push({ path, message });
  const known = new Set<string>();
  let lastMove = -1;

  board.moves.forEach((move, m) => {
    const index = moveIds.indexOf(move.at);
    if (index < 0) bad(`moves[${m}].at`, `"${move.at}" is not a move of this walkthrough`);
    else if (index <= lastMove) bad(`moves[${m}].at`, `"${move.at}" must come after the previous board move, in walkthrough order`);
    else lastMove = index;

    move.draw.forEach((action: Action, a) => {
      const at = `moves[${m}].draw[${a}]`;
      const ref = (key: string, id: string) => {
        if (!known.has(id)) bad(`${at}.${key}`, `"${id}" has not been written yet`);
      };
      const place = (key: string, p: Place) => {
        if (Array.isArray(p)) {
          if (p[0] < 0 || p[0] > GRID_W || p[1] < 0 || p[1] > GRID_H) bad(`${at}.${key}`, `[${p[0]}, ${p[1]}] is outside the ${GRID_W} x ${GRID_H} board`);
        } else ref(`${key}.${'after' in p ? 'after' : 'below'}`, 'after' in p ? p.after : p.below);
      };
      const define = (id: string | undefined) => {
        if (!id) return;
        if (known.has(id)) bad(`${at}.id`, `id "${id}" is already used on this board`);
        known.add(id);
      };
      switch (action.do) {
        case 'write': place('at', action.at); define(action.id); break;
        case 'pill': place('at', action.at); define(action.id); break;
        case 'prop':
          if (action.at) place('at', action.at);
          if (action.on) (typeof action.on === 'string' ? [action.on] : action.on).forEach((id) => ref('on', id));
          define(action.id);
          break;
        case 'underline': case 'circle': case 'box': case 'strike': case 'dot': ref('target', action.target); define(action.id); break;
        case 'split': ref('after', action.after); define(action.id); break;
        case 'arrow': ref('from', action.from); ref('to', action.to); define(action.id); if (action.label) known.add(`${action.id ?? `m${a}`}.label`); break;
        case 'motion': ref('from', action.from); ref('to', action.to); define(action.id); break;
        case 'move':
          ref('id', action.id);
          if (typeof action.to === 'string') ref('to', action.to);
          else if (action.to[0] < 0 || action.to[0] > GRID_W || action.to[1] < 0 || action.to[1] > GRID_H) bad(`${at}.to`, `[${action.to[0]}, ${action.to[1]}] is outside the board`);
          break;
        case 'replace': ref('target', action.target); define(action.id ?? `${action.target}.new`); break;
        case 'clear': action.ids?.forEach((id) => ref('ids', id)); break;
      }
    });
  });

  // Where everything ends up, using estimated text sizes: nothing may leave the board.
  const compiled = compileBoard(board);
  for (const item of compiled.items) {
    for (const p of item.pos) {
      const r = itemRectAt(item, p.from + 1);
      if (r.x < -SLACK || r.y < -SLACK || r.x + r.w > GRID_W + SLACK || r.y + r.h > GRID_H + SLACK) {
        bad(`items["${item.id}"]`, `sits outside the ${GRID_W} x ${GRID_H} board (x ${Math.round(r.x)}, y ${Math.round(r.y)}, ${Math.round(r.w)} wide, ${Math.round(r.h)} tall)`);
        break;
      }
    }
  }
  return problems;
}
