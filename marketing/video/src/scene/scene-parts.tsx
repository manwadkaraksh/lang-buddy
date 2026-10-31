// Copied from components/learn (the app). Re-copy if the backdrop changes.
import type { CSSProperties, ReactNode } from "react";

/** Small drawing helpers shared by the backdrops. Everything uses the colour variables from learn.css, so it follows the time of day. */
export const fill = (token: string): CSSProperties => ({ fill: `var(--${token})` });
export const TEXT: CSSProperties = { fontFamily: "var(--font-sans), sans-serif", fontWeight: 800 };
export const LAMP_LIT: CSSProperties = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.55 + var(--bd-lamp-o) * 0.45)" };
export const GLASS: CSSProperties = { fill: "#dfe9ef", opacity: 0.7 };

/** A soft round glow in the lamp colour. It is faint by day and strong at night, so lights (not the whole scene) carry the night. */
export function Glow({ cx, cy, r, strength = 0.3 }: { cx: number; cy: number; r: number; strength?: number }) {
  // Twelve stacked circles stand in for a soft gradient (no gradient ids, so it works in any number of scenes on a page).
  return (
    <g>
      {[1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.31, 0.23, 0.16, 0.1, 0.05].map((k) => (
        <circle key={k} cx={cx} cy={cy} r={r * k} style={{ fill: "var(--bd-lamp-colour)", opacity: `calc(var(--bd-lamp-o) * ${(strength * 0.17).toFixed(3)})` }} />
      ))}
    </g>
  );
}

/** A bare bulb hanging on a cord, with a shade. The bulb is dim by day and bright at night. */
export function PendantLamp({ x, top = 0, drop = 40, shade = "bd-metal", width = 30 }: { x: number; top?: number; drop?: number; shade?: string; width?: number }) {
  const y = top + drop;
  return (
    <g>
      <rect x={x - 1} y={top} width="2" height={drop} style={fill("bd-metal")} />
      <Glow cx={x} cy={y + 12} r={width * 1.5} strength={0.55} />
      <path d={`M${x - width / 2} ${y + 10} Q${x} ${y - 10} ${x + width / 2} ${y + 10} Z`} style={fill(shade)} />
      <circle cx={x} cy={y + 12} r="4.5" style={LAMP_LIT} />
    </g>
  );
}

/** A ceiling tube light fitting (fluorescent or LED strip) with its glow. */
export function CeilingTube({ x, y = 18, w = 56 }: { x: number; y?: number; w?: number }) {
  return (
    <g>
      <Glow cx={x} cy={y + 14} r={w * 0.9} strength={0.42} />
      <rect x={x - w / 2 - 3} y={y - 2} width={w + 6} height="7" rx="2" style={fill("bd-metal")} />
      <rect x={x - w / 2} y={y + 1} width={w} height="4" rx="2" style={LAMP_LIT} />
    </g>
  );
}

/** A round ceiling downlight, drawn as a bulb in a housing. */
export function Downlight({ x, y = 18 }: { x: number; y?: number }) {
  return (
    <g>
      <Glow cx={x} cy={y + 12} r={34} strength={0.4} />
      <rect x={x - 9} y={y - 3} width="18" height="6" rx="3" style={fill("bd-metal")} />
      <ellipse cx={x} cy={y + 3} rx="6" ry="2.6" style={LAMP_LIT} />
    </g>
  );
}

/** A potted plant (a pot and a few leaves). */
export function Plant({ x, base, h = 34, pot = "bd-accent-1" }: { x: number; base: number; h?: number; pot?: string }) {
  return (
    <g>
      <ellipse cx={x} cy={base + 1} rx="13" ry="3" style={{ fill: "#000", opacity: 0.12 }} />
      <path d={`M${x - 10} ${base - 16} L${x + 10} ${base - 16} L${x + 8} ${base} L${x - 8} ${base} Z`} style={fill(pot)} />
      <rect x={x - 11} y={base - 19} width="22" height="4" rx="2" style={fill(pot)} />
      <path d={`M${x} ${base - 19} Q${x - 18} ${base - 19 - h * 0.55} ${x - 8} ${base - 19 - h} Q${x - 2} ${base - 19 - h * 0.5} ${x} ${base - 19} Z`} style={fill("bd-plant")} />
      <path d={`M${x} ${base - 19} Q${x + 18} ${base - 19 - h * 0.5} ${x + 9} ${base - 19 - h * 0.9} Q${x + 2} ${base - 19 - h * 0.45} ${x} ${base - 19} Z`} style={fill("bd-plant")} />
      <path d={`M${x} ${base - 19} Q${x - 3} ${base - 19 - h * 0.6} ${x + 1} ${base - 19 - h * 1.1} Q${x + 5} ${base - 19 - h * 0.55} ${x} ${base - 19} Z`} style={{ fill: "var(--bd-plant)", opacity: 0.85 }} />
    </g>
  );
}

/** A round wall clock. `hand` is where the hour and minute hands end, as offsets from the centre. */
export function WallClock({ cx, cy, r = 13, hour = [0, -6], minute = [6, 0] }: { cx: number; cy: number; r?: number; hour?: [number, number]; minute?: [number, number] }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r + 2} style={fill("bd-metal")} />
      <circle cx={cx} cy={cy} r={r} style={fill("bd-paper")} />
      {[[0, -1], [1, 0], [0, 1], [-1, 0]].map(([dx, dy]) => (
        <circle key={`${dx}${dy}`} cx={cx + dx * (r - 3)} cy={cy + dy * (r - 3)} r="0.9" style={fill("bd-wood-2")} />
      ))}
      <path d={`M${cx} ${cy} L${cx + hour[0] * (r / 13)} ${cy + hour[1] * (r / 13)} M${cx} ${cy} L${cx + minute[0] * (r / 13) * 1.4} ${cy + minute[1] * (r / 13) * 1.4}`} strokeWidth="1.6" strokeLinecap="round" fill="none" style={{ stroke: "var(--bd-wood-2)" }} />
    </g>
  );
}

/** A soft shadow on the floor under an object. */
export function Shadow({ cx, cy, rx, ry = 3 }: { cx: number; cy: number; rx: number; ry?: number }) {
  return <ellipse cx={cx} cy={cy} rx={rx} ry={ry} style={{ fill: "#000", opacity: 0.12 }} />;
}

/** Sign text. Real German words keep their spelling; the artwork is hidden from screen readers by the Backdrop. */
export function SignText({ x, y, size = 9, children, fillColour = "var(--bd-paper)", anchor = "middle" }: { x: number; y: number; size?: number; children: ReactNode; fillColour?: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y} textAnchor={anchor} fontSize={size} style={{ ...TEXT, fill: fillColour }}>
      {children}
    </text>
  );
}

/** A framed picture or poster with a simple scene inside. */
export function Frame({ x, y, w, h, tone = "bd-accent-2" }: { x: number; y: number; w: number; h: number; tone?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="2" style={fill("bd-wood-2")} />
      <rect x={x + 3} y={y + 3} width={w - 6} height={h - 6} style={{ fill: "var(--bd-paper)" }} />
      <rect x={x + 3} y={y + (h - 6) * 0.55 + 3} width={w - 6} height={(h - 6) * 0.45} style={{ ...fill(tone), opacity: 0.7 }} />
      <circle cx={x + w * 0.68} cy={y + h * 0.34} r={Math.min(w, h) * 0.12} style={{ fill: "var(--bd-accent-3)", opacity: 0.9 }} />
    </g>
  );
}

/** Wooden floor boards, drawn as long lines. */
export function Boards({ y = 172, h = 68, gap = 12 }: { y?: number; h?: number; gap?: number }) {
  return (
    <g>
      {Array.from({ length: Math.floor(h / gap) }, (_, i) => (
        <rect key={i} x="0" y={y + (i + 1) * gap - 1} width="400" height="1.2" style={{ fill: "var(--bd-wood-2)", opacity: 0.22 }} />
      ))}
    </g>
  );
}

/** A skirting board along the foot of the wall. */
export function Skirting({ y = 166 }: { y?: number }) {
  return <rect x="0" y={y} width="400" height="6" style={{ fill: "var(--bd-paper)", opacity: 0.55 }} />;
}
