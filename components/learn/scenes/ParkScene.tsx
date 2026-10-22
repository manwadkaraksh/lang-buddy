const fill = (token: string) => ({ fill: `var(--${token})` });

function Tree({ x, scale = 1 }: { x: number; scale?: number }) {
  return (
    <g transform={`translate(${x} 0) scale(${scale})`} style={{ transformOrigin: `${x}px 172px` }}>
      <rect x="-5" y="104" width="10" height="68" rx="3" style={fill("bd-wood-2")} />
      <circle cx="0" cy="86" r="34" style={fill("bd-plant")} />
      <circle cx="-22" cy="102" r="22" style={fill("bd-plant")} />
      <circle cx="22" cy="102" r="22" style={fill("bd-plant")} />
    </g>
  );
}

/** The park (Mauerpark): sky, trees, grass and a flea-market stall with an awning, a lamp and a vase. Outdoors, so no wall. */
export function ParkScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-sky")} />
      {/* the sun or moon, moved by the same time-of-day variables as the windows indoors */}
      <g style={{ transform: "translate(calc(300px + var(--bd-sun-x) * 3), calc(34px + var(--bd-sun-y) * 2))", opacity: "var(--bd-sun-o)" }}>
        <circle r="16" style={fill("bd-sun")} />
      </g>
      <g style={{ transform: "translate(330px, 44px)", opacity: "var(--bd-moon-o)" }}>
        <circle r="13" style={{ fill: "#f4f1e4" }} />
        <circle cx="6" cy="-4" r="11" style={fill("bd-sky")} />
      </g>

      <rect y="150" width="400" height="90" style={fill("bd-grass")} />
      <path d="M0 196 Q200 172 400 200 L400 240 L0 240 Z" style={fill("bd-floor")} />

      <Tree x={44} />
      <Tree x={352} scale={0.85} />

      {/* the stall: awning, table, a lamp and a vase for sale */}
      <path d="M118 78 L282 78 L292 104 L108 104 Z" style={fill("bd-accent-1")} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${128 + i * 40} 78 L${148 + i * 40} 78 L${152 + i * 40} 104 L${132 + i * 40} 104 Z`} style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
      ))}
      <rect x="120" y="104" width="4" height="68" style={fill("bd-wood-2")} />
      <rect x="276" y="104" width="4" height="68" style={fill("bd-wood-2")} />
      <rect x="112" y="142" width="176" height="8" rx="2" style={fill("bd-wood")} />
      <rect x="120" y="150" width="4" height="22" style={fill("bd-wood-2")} />
      <rect x="276" y="150" width="4" height="22" style={fill("bd-wood-2")} />
      {/* lamp */}
      <path d="M150 112 L172 112 L166 130 L156 130 Z" style={fill("bd-accent-3")} />
      <rect x="159" y="130" width="4" height="12" style={fill("bd-metal")} />
      {/* vase */}
      <path d="M214 142 Q204 130 212 118 L224 118 Q232 130 222 142 Z" style={fill("bd-accent-2")} />
      <rect x="213" y="112" width="12" height="8" rx="2" style={fill("bd-accent-2")} />
    </g>
  );
}
