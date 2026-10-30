import type { CSSProperties } from "react";
import { strokePath } from "@/lib/board/draw";
import { PROPS, type PropName } from "@/lib/board/props";
import { cn } from "@/lib/utils";

/** One line-drawn object in the board's pen style. Colour comes from `currentColor`; each stroke draws in turn when `draw` is given. */
export function PropArt({ name, className, draw }: { name: PropName; className?: string; draw?: { delay: number; ms: number } }) {
  const def = PROPS[name];
  return (
    <svg viewBox={`0 0 ${def.w} ${def.h}`} aria-hidden className={cn("block overflow-visible", className)}>
      {def.strokes.map((stroke, index) => {
        const each = draw ? draw.ms / def.strokes.length : 0;
        const style = draw
          ? ({ "--d": `${Math.round(each)}ms`, "--w": `${Math.round(draw.delay + each * index)}ms` } as CSSProperties)
          : undefined;
        return <path key={index} d={strokePath(stroke, `${name}${index}`)} pathLength={1} className={draw ? "lb-a-draw" : undefined} style={style} />;
      })}
    </svg>
  );
}
