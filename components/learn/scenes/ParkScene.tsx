import { fill, Glow, LAMP_LIT, Shadow, SignText } from "./scene-parts";

function Tree({ x, scale = 1, tone = "bd-plant" }: { x: number; scale?: number; tone?: string }) {
  return (
    <g transform={`translate(${x} 0) scale(${scale})`} style={{ transformOrigin: `${x}px 172px` }}>
      <Shadow cx={0} cy={172} rx={30} ry={4} />
      <rect x="-5" y="104" width="10" height="68" rx="3" style={fill("bd-wood-2")} />
      <rect x="-1" y="116" width="2" height="30" style={{ fill: "#000", opacity: 0.1 }} />
      <circle cx="0" cy="86" r="34" style={fill(tone)} />
      <circle cx="-22" cy="102" r="22" style={fill(tone)} />
      <circle cx="22" cy="102" r="22" style={fill(tone)} />
      <circle cx="-8" cy="76" r="14" style={{ fill: "#fff", opacity: 0.1 }} />
      <circle cx="14" cy="96" r="12" style={{ fill: "#000", opacity: 0.07 }} />
    </g>
  );
}

/** The park (Mauerpark): sky, far hills, a graffiti wall, trees, a path with a bench, a lamp post, a bin, a signpost, flowers, a dog and a flea-market stall with an awning, a lamp and a vase. Outdoors, so no wall. */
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
      {/* stars and a few clouds */}
      {[[40, 24], [90, 44], [150, 16], [220, 36], [260, 20], [370, 70]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" style={{ fill: "#fff", opacity: "calc(var(--bd-moon-o) * 0.9)" }} />
      ))}
      {[[70, 34, 1], [210, 54, 0.8]].map(([x, y, s]) => (
        <g key={x} style={{ opacity: "calc(1 - var(--bd-moon-o) * 0.75)" }}>
          <ellipse cx={x} cy={y} rx={26 * s} ry={7 * s} style={{ fill: "#fff", opacity: 0.8 }} />
          <ellipse cx={x + 14 * s} cy={y - 5 * s} rx={16 * s} ry={7 * s} style={{ fill: "#fff", opacity: 0.8 }} />
        </g>
      ))}

      {/* far hills and city roofs */}
      <path d="M0 132 Q90 104 190 128 T400 118 L400 160 L0 160 Z" style={{ fill: "var(--bd-plant)", opacity: 0.45 }} />
      {[[8, 120, 22, 22], [34, 112, 18, 30], [330, 112, 20, 30], [354, 120, 24, 22], [380, 108, 18, 34]].map(([x, y, w, h]) => (
        <rect key={x} x={x} y={y} width={w} height={h} style={{ fill: "var(--bd-metal)", opacity: 0.5 }} />
      ))}

      <rect y="150" width="400" height="90" style={fill("bd-grass")} />
      <path d="M0 196 Q200 172 400 200 L400 240 L0 240 Z" style={fill("bd-floor")} />
      <path d="M0 196 Q200 172 400 200" fill="none" strokeWidth="2" style={{ stroke: "var(--bd-paper)", opacity: 0.35 }} />

      {/* the old wall with graffiti */}
      <rect x="0" y="116" width="86" height="44" style={{ fill: "var(--bd-wall)" }} />
      <rect x="0" y="112" width="86" height="6" style={{ fill: "var(--bd-metal)", opacity: 0.6 }} />
      <path d="M6 148 Q18 124 30 144 Q38 130 48 148" strokeWidth="5" strokeLinecap="round" fill="none" style={{ stroke: "var(--bd-accent-1)" }} />
      <circle cx="62" cy="134" r="9" style={fill("bd-accent-2")} />
      <path d="M54 146 L72 146" strokeWidth="4" strokeLinecap="round" style={{ stroke: "var(--bd-accent-3)" }} />

      <Tree x={98} scale={0.9} tone="bd-plant" />
      <Tree x={356} scale={0.85} tone="bd-plant" />
      <Tree x={394} scale={0.65} tone="bd-plant" />

      {/* the stall with a sign on its awning */}
      <path d="M118 78 L282 78 L292 104 L108 104 Z" style={fill("bd-accent-1")} />
      {[0, 1, 2, 3].map((i) => (
        <path key={i} d={`M${128 + i * 40} 78 L${148 + i * 40} 78 L${152 + i * 40} 104 L${132 + i * 40} 104 Z`} style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
      ))}
      <rect x="150" y="62" width="100" height="14" rx="3" style={fill("bd-wood-2")} />
      <SignText x={200} y={72.5} size={9}>Flohmarkt</SignText>
      <rect x="120" y="104" width="4" height="68" style={fill("bd-wood-2")} />
      <rect x="276" y="104" width="4" height="68" style={fill("bd-wood-2")} />
      <rect x="112" y="142" width="176" height="8" rx="2" style={fill("bd-wood")} />
      <rect x="120" y="150" width="4" height="22" style={fill("bd-wood-2")} />
      <rect x="276" y="150" width="4" height="22" style={fill("bd-wood-2")} />
      <path d="M150 112 L172 112 L166 130 L156 130 Z" style={fill("bd-accent-3")} />
      <rect x="159" y="130" width="4" height="12" style={fill("bd-metal")} />
      <path d="M214 142 Q204 130 212 118 L224 118 Q232 130 222 142 Z" style={fill("bd-accent-2")} />
      <rect x="213" y="112" width="12" height="8" rx="2" style={fill("bd-accent-2")} />
      {[[242, "bd-accent-1"], [252, "bd-plant"], [262, "bd-accent-3"]].map(([x, c]) => (
        <rect key={x as number} x={x as number} y="126" width="8" height="16" rx="1" style={fill(c as string)} />
      ))}
      <Shadow cx={200} cy={173} rx={90} />

      {/* a signpost, a bench, a bin and a lamp post along the path */}
      <rect x="300" y="116" width="4" height="56" style={fill("bd-metal")} />
      <path d="M304 118 L344 118 L350 124 L344 130 L304 130 Z" style={fill("bd-accent-2")} />
      <SignText x={324} y={127} size={6.5}>Mauerpark</SignText>
      <rect x="14" y="166" width="58" height="5" rx="2" style={fill("bd-wood")} />
      <rect x="14" y="156" width="58" height="4" rx="2" style={fill("bd-wood")} />
      <rect x="18" y="171" width="4" height="12" style={fill("bd-wood-2")} />
      <rect x="64" y="171" width="4" height="12" style={fill("bd-wood-2")} />
      <rect x="326" y="150" width="16" height="22" rx="3" style={fill("bd-plant")} />
      <rect x="324" y="148" width="20" height="4" rx="2" style={fill("bd-metal")} />
      <rect x="386" y="96" width="4" height="78" style={fill("bd-metal")} />
      <rect x="378" y="92" width="20" height="8" rx="4" style={fill("bd-metal")} />
      <Glow cx={388} cy={102} r={44} strength={0.55} />
      <ellipse cx="388" cy="100" rx="6" ry="3" style={LAMP_LIT} />

      {/* flowers and a dog on the grass */}
      {[[96, 182], [108, 186], [120, 180], [262, 190], [276, 186]].map(([x, y]) => (
        <g key={`${x}`}>
          <rect x={x} y={y} width="1.5" height="8" style={fill("bd-plant")} />
          <circle cx={x + 0.7} cy={y - 1} r="3" style={fill(x % 2 ? "bd-accent-1" : "bd-accent-3")} />
        </g>
      ))}
      <ellipse cx="236" cy="204" rx="14" ry="6" style={fill("bd-wood")} />
      <circle cx="250" cy="198" r="5" style={fill("bd-wood")} />
      <path d="M254 194 L258 190 L258 196 Z" style={fill("bd-wood-2")} />
      <rect x="226" y="206" width="3" height="7" style={fill("bd-wood-2")} />
      <rect x="240" y="206" width="3" height="7" style={fill("bd-wood-2")} />
      <path d="M222 202 Q216 196 218 192" strokeWidth="2.5" strokeLinecap="round" fill="none" style={{ stroke: "var(--bd-wood)" }} />
    </g>
  );
}
