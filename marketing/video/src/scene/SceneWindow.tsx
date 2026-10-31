// Copied from components/learn (the app). Re-copy if the backdrop changes.
const fill = (token: string) => ({ fill: `var(--${token})` });

/** Roof lines of the buildings seen through a window: [left offset, width, height] as fractions of the window. */
const SKYLINE: ReadonlyArray<readonly [number, number, number]> = [
  [0, 0.26, 0.3],
  [0.26, 0.2, 0.5],
  [0.46, 0.22, 0.34],
  [0.68, 0.32, 0.46],
];
/** Fixed star positions as fractions of the window (no random numbers, so the server and browser draw the same). */
const STARS: ReadonlyArray<readonly [number, number]> = [
  [0.12, 0.12],
  [0.34, 0.26],
  [0.6, 0.1],
  [0.82, 0.22],
  [0.74, 0.42],
  [0.2, 0.4],
];

/**
 * A window onto the outside. The sky, sun or moon, stars and the lit windows of the buildings opposite all come from the
 * time-of-day variables on the scene (see learn.css), so a room shows the night through its window.
 */
export function SceneWindow({ x, y, w, h, sill = true }: { x: number; y: number; w: number; h: number; sill?: boolean }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const base = y + h;
  return (
    <g>
      <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="6" style={fill("bd-wood")} />
      <rect x={x} y={y} width={w} height={h} rx="2" style={fill("bd-sky")} />
      {/* stars: only at night */}
      {STARS.map(([fx, fy]) => (
        <circle key={`${fx}-${fy}`} cx={x + w * fx} cy={y + h * fy} r="1" style={{ fill: "#fff", opacity: "calc(var(--bd-moon-o) * 0.9)" }} />
      ))}
      {/* The sun sits low in the morning and evening and high at midday; at night it fades out and the moon fades in. */}
      <g style={{ transform: `translate(calc(${cx}px + var(--bd-sun-x)), calc(${cy - h * 0.12}px + var(--bd-sun-y)))`, opacity: "var(--bd-sun-o)" }}>
        <circle r={Math.min(11, w * 0.14)} style={fill("bd-sun")} />
      </g>
      <g style={{ transform: `translate(${x + w * 0.7}px, ${y + h * 0.26}px)`, opacity: "var(--bd-moon-o)" }}>
        <circle r="8" style={{ fill: "#f4f1e4" }} />
        <circle cx="4" cy="-3" r="7" style={fill("bd-sky")} />
      </g>
      {/* the buildings opposite, with lit windows that show up at night */}
      {SKYLINE.map(([fx, fw, fh]) => (
        <g key={fx}>
          <rect x={x + w * fx} y={base - h * fh} width={w * fw} height={h * fh} style={{ fill: "var(--bd-metal)", opacity: 0.5 }} />
          {[0, 1].map((r) =>
            [0, 1].map((c) => (
              <rect
                key={`${r}${c}`}
                x={x + w * fx + w * fw * (0.2 + c * 0.42)}
                y={base - h * fh + h * 0.07 + r * h * 0.13}
                width={w * fw * 0.24}
                height={h * 0.07}
                style={{ fill: "var(--bd-lamp-colour)", opacity: `calc(var(--bd-moon-o) * ${(r + c) % 2 ? 0.95 : 0.55})` }}
              />
            )),
          )}
        </g>
      ))}
      <rect x={cx - 1.5} y={y} width="3" height={h} style={fill("bd-wood")} />
      <rect x={x} y={cy - 1.5} width={w} height="3" style={fill("bd-wood")} />
      {/* a pale reflection on the glass */}
      <polygon points={`${x + w * 0.1},${y} ${x + w * 0.25},${y} ${x + w * 0.05},${y + h * 0.5} ${x},${y + h * 0.5}`} style={{ fill: "#fff", opacity: 0.12 }} />
      {sill ? <rect x={x - 10} y={base + 6} width={w + 20} height="5" rx="2" style={fill("bd-wood-2")} /> : null}
    </g>
  );
}
