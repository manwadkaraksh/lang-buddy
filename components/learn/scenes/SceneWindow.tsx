const fill = (token: string) => ({ fill: `var(--${token})` });

/** A window whose sky, sun or moon come from the time-of-day variables on the scene (see learn.css). */
export function SceneWindow({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const cx = x + w / 2;
  const cy = y + h / 2;
  return (
    <g>
      <rect x={x - 6} y={y - 6} width={w + 12} height={h + 12} rx="6" style={fill("bd-wood")} />
      <rect x={x} y={y} width={w} height={h} rx="2" style={fill("bd-sky")} />
      {/* The sun sits low in the morning and evening and high at midday; at night it fades out and the moon fades in. */}
      <g style={{ transform: `translate(calc(${cx}px + var(--bd-sun-x)), calc(${cy}px + var(--bd-sun-y)))`, opacity: "var(--bd-sun-o)" }}>
        <circle r="11" style={fill("bd-sun")} />
      </g>
      <g style={{ transform: `translate(${cx + 10}px, ${cy - 10}px)`, opacity: "var(--bd-moon-o)" }}>
        <circle r="9" style={{ fill: "#f4f1e4" }} />
        <circle cx="4" cy="-3" r="8" style={fill("bd-sky")} />
      </g>
      <rect x={cx - 1.5} y={y} width="3" height={h} style={fill("bd-wood")} />
      <rect x={x} y={cy - 1.5} width={w} height="3" style={fill("bd-wood")} />
    </g>
  );
}
