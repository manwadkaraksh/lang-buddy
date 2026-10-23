
const fill = (token: string) => ({ fill: `var(--${token})` });
const LAMP_LIT = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.55 + var(--bd-lamp-o) * 0.45)" };

/** A city street in front of the cinema: sky, a lit marquee, flats either side, the pavement and a street lamp. */
export function StreetScene() {
  return (
    <g>
      <rect width="400" height="172" style={fill("bd-sky")} />
      {/* the sun is low in the morning and evening; at night it fades out and the moon fades in */}
      <g style={{ transform: "translate(calc(330px + var(--bd-sun-x)), calc(34px + var(--bd-sun-y)))", opacity: "var(--bd-sun-o)" }}>
        <circle r="12" style={fill("bd-sun")} />
      </g>
      <g style={{ transform: "translate(338px, 30px)", opacity: "var(--bd-moon-o)" }}>
        <circle r="10" style={{ fill: "#f4f1e4" }} />
        <circle cx="4" cy="-3" r="9" style={fill("bd-sky")} />
      </g>

      {/* flats on the left and right */}
      <rect x="0" y="48" width="104" height="124" style={fill("bd-accent-2")} />
      <rect x="300" y="36" width="100" height="136" style={fill("bd-accent-1")} />
      {[[16, 64], [58, 64], [16, 104], [58, 104]].map(([x, y]) => (
        <rect key={`l${x}-${y}`} x={x} y={y} width="30" height="26" rx="2" style={LAMP_LIT} />
      ))}
      {[[314, 52], [356, 52], [314, 94], [356, 94]].map(([x, y]) => (
        <rect key={`r${x}-${y}`} x={x} y={y} width="30" height="26" rx="2" style={LAMP_LIT} />
      ))}

      {/* the cinema */}
      <rect x="116" y="56" width="168" height="116" style={fill("bd-wood-2")} />
      <rect x="108" y="44" width="184" height="26" rx="5" style={fill("bd-wood")} />
      <rect x="116" y="49" width="168" height="16" rx="3" style={LAMP_LIT} />
      <circle cx="200" cy="57" r="70" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.22)" }} />
      <rect x="130" y="82" width="38" height="52" rx="2" style={fill("bd-accent-3")} />
      <rect x="232" y="82" width="38" height="52" rx="2" style={fill("bd-accent-2")} />
      <rect x="178" y="100" width="44" height="72" rx="3" style={fill("bd-metal")} />
      <rect x="183" y="105" width="34" height="67" rx="2" style={LAMP_LIT} />

      {/* pavement and kerb */}
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <rect y="172" width="400" height="5" style={fill("bd-metal")} />
      <rect y="214" width="400" height="26" style={{ fill: "var(--bd-metal)", opacity: 0.55 }} />

      {/* street lamp */}
      <rect x="276" y="104" width="5" height="76" rx="2" style={fill("bd-metal")} />
      <circle cx="278" cy="102" r="7" style={LAMP_LIT} />
      <circle cx="278" cy="102" r="26" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.3)" }} />
    </g>
  );
}
