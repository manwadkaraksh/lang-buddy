import { fill, Glow, LAMP_LIT, Shadow, SignText } from "./scene-parts";

function Windows({ x, y, cols, rows, w = 20, h = 22, gapX = 12, gapY = 12 }: { x: number; y: number; cols: number; rows: number; w?: number; h?: number; gapX?: number; gapY?: number }) {
  return (
    <g>
      {Array.from({ length: rows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => (
          <g key={`${r}-${c}`}>
            <rect x={x + c * (w + gapX)} y={y + r * (h + gapY)} width={w} height={h} rx="2" style={{ ...LAMP_LIT, opacity: (r + c) % 3 === 0 ? "calc(0.55 + var(--bd-lamp-o) * 0.45)" : "calc(0.3 + var(--bd-lamp-o) * 0.25)" }} />
            <rect x={x + c * (w + gapX) + w / 2 - 0.8} y={y + r * (h + gapY)} width="1.6" height={h} style={fill("bd-wood-2")} />
            <rect x={x + c * (w + gapX) - 2} y={y + r * (h + gapY) + h} width={w + 4} height="3" rx="1" style={fill("bd-wood-2")} />
          </g>
        )),
      )}
    </g>
  );
}

/** A city street in front of the cinema: sky, far roofs, flats either side with a pharmacy and a flower shop, the cinema with its lit KINO marquee and posters, a street lamp, a bike, a bench, a bin, the pavement and a parked car. */
export function StreetScene() {
  return (
    <g>
      <rect width="400" height="172" style={fill("bd-sky")} />
      {/* the sun is low in the morning and evening; at night it fades out and the moon fades in */}
      <g style={{ transform: "translate(calc(330px + var(--bd-sun-x)), calc(30px + var(--bd-sun-y)))", opacity: "var(--bd-sun-o)" }}>
        <circle r="12" style={fill("bd-sun")} />
      </g>
      <g style={{ transform: "translate(338px, 26px)", opacity: "var(--bd-moon-o)" }}>
        <circle r="10" style={{ fill: "#f4f1e4" }} />
        <circle cx="4" cy="-3" r="9" style={fill("bd-sky")} />
      </g>
      {[[110, 14], [160, 28], [230, 10], [284, 22], [60, 30]].map(([x, y]) => (
        <circle key={`${x}`} cx={x} cy={y} r="1.2" style={{ fill: "#fff", opacity: "calc(var(--bd-moon-o) * 0.9)" }} />
      ))}
      {/* far roofs */}
      {[[104, 30, 24], [210, 22, 30], [262, 32, 22]].map(([x, h, w]) => (
        <rect key={x} x={x} y={80 - h} width={w} height={h + 20} style={{ fill: "var(--bd-metal)", opacity: 0.35 }} />
      ))}

      {/* the flat block on the left, with a pharmacy below */}
      <rect x="0" y="40" width="106" height="132" style={fill("bd-accent-2")} />
      <rect x="0" y="40" width="106" height="6" style={{ fill: "var(--bd-paper)", opacity: 0.5 }} />
      <Windows x={10} y={56} cols={3} rows={2} w={18} h={22} gapX={10} gapY={14} />
      <rect x="6" y="80" width="26" height="4" rx="1" style={fill("bd-metal")} />
      <rect x="0" y="122" width="106" height="50" style={{ fill: "var(--bd-wall)", opacity: 0.85 }} />
      <rect x="4" y="112" width="98" height="14" rx="2" style={fill("bd-plant")} />
      <rect x="10" y="115" width="8" height="8" style={{ fill: "var(--bd-paper)" }} />
      <rect x="12" y="116" width="4" height="6" style={fill("bd-plant")} />
      <rect x="10.5" y="118" width="7" height="2" style={fill("bd-plant")} />
      <SignText x={62} y={124} size={9}>Apotheke</SignText>
      <rect x="12" y="132" width="50" height="40" rx="2" style={{ ...GLASS, opacity: 0.8 }} />
      <rect x="72" y="132" width="24" height="40" rx="2" style={fill("bd-metal")} />
      <rect x="16" y="150" width="42" height="4" rx="1" style={fill("bd-wood-2")} />

      {/* the flat block on the right, with a flower shop below */}
      <rect x="296" y="30" width="104" height="142" style={fill("bd-accent-1")} />
      <rect x="296" y="30" width="104" height="6" style={{ fill: "var(--bd-paper)", opacity: 0.5 }} />
      <Windows x={306} y={44} cols={3} rows={2} w={18} h={22} gapX={10} gapY={14} />
      <rect x="302" y="68" width="26" height="4" rx="1" style={fill("bd-metal")} />
      <rect x="296" y="116" width="104" height="56" style={{ fill: "var(--bd-wall)", opacity: 0.85 }} />
      <path d="M296 116 L400 116 L400 128 L296 128 Z" style={fill("bd-accent-3")} />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={300 + i * 20} y="116" width="10" height="12" style={{ fill: "var(--bd-paper)", opacity: 0.55 }} />
      ))}
      <SignText x={348} y={112} size={9} fillColour="var(--bd-wood-2)">Blumen</SignText>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={306 + i * 22} y="150" width="14" height="20" rx="2" style={fill("bd-wood-2")} />
          <circle cx={313 + i * 22} cy="146" r="7" style={fill(["bd-accent-1", "bd-accent-3", "bd-plant", "bd-accent-2"][i])} />
          <circle cx={310 + i * 22} cy="142" r="4" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
        </g>
      ))}

      {/* the cinema with its marquee, posters and doors */}
      <rect x="116" y="56" width="168" height="116" style={fill("bd-wood-2")} />
      <rect x="108" y="40" width="184" height="30" rx="5" style={fill("bd-wood")} />
      <rect x="116" y="45" width="168" height="20" rx="3" style={LAMP_LIT} />
      <circle cx="200" cy="56" r="72" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.22)" }} />
      <SignText x={200} y={61} size={15} fillColour="var(--bd-wood-2)">KINO</SignText>
      {Array.from({ length: 9 }, (_, i) => (
        <circle key={i} cx={122 + i * 19} cy="45" r="1.6" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
      ))}
      {[[126, "bd-accent-3"], [240, "bd-accent-2"]].map(([x, c]) => (
        <g key={x as number}>
          <rect x={x as number} y="80" width="42" height="56" rx="2" style={fill("bd-wood")} />
          <rect x={(x as number) + 4} y="84" width="34" height="48" style={{ ...fill(c as string), opacity: 0.85 }} />
          <circle cx={(x as number) + 21} cy="102" r="8" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
          <rect x={(x as number) + 8} y="116" width="26" height="4" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
        </g>
      ))}
      <rect x="176" y="98" width="48" height="74" rx="3" style={fill("bd-metal")} />
      <rect x="181" y="103" width="38" height="69" rx="2" style={LAMP_LIT} />
      <rect x="199" y="103" width="2" height="69" style={fill("bd-metal")} />
      <rect x="178" y="84" width="44" height="10" rx="2" style={fill("bd-accent-1")} />
      <SignText x={200} y={92} size={7}>Kasse</SignText>

      {/* the pavement, kerb and road */}
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={i * 36} y="174" width="1.5" height="40" style={{ fill: "var(--bd-metal)", opacity: 0.18 }} />
      ))}
      <rect y="172" width="400" height="5" style={fill("bd-metal")} />
      <rect y="214" width="400" height="26" style={{ fill: "var(--bd-metal)", opacity: 0.6 }} />
      <rect y="212" width="400" height="3" style={{ fill: "var(--bd-paper)", opacity: 0.5 }} />
      {[20, 100, 180, 260, 340].map((x) => (
        <rect key={x} x={x} y="228" width="32" height="3" style={{ fill: "var(--bd-paper)", opacity: 0.7 }} />
      ))}

      {/* a street lamp, a bench, a bin and a bike */}
      <rect x="276" y="96" width="5" height="80" rx="2" style={fill("bd-metal")} />
      <rect x="268" y="92" width="20" height="8" rx="4" style={fill("bd-metal")} />
      <Glow cx={278} cy={102} r={46} strength={0.6} />
      <ellipse cx="278" cy="100" rx="6" ry="3" style={LAMP_LIT} />
      <rect x="130" y="176" width="40" height="4" rx="2" style={fill("bd-wood")} />
      <rect x="130" y="168" width="40" height="3" rx="1.5" style={fill("bd-wood")} />
      <rect x="134" y="180" width="3" height="9" style={fill("bd-wood-2")} />
      <rect x="163" y="180" width="3" height="9" style={fill("bd-wood-2")} />
      <rect x="106" y="156" width="16" height="22" rx="3" style={fill("bd-plant")} />
      <rect x="104" y="154" width="20" height="4" rx="2" style={fill("bd-metal")} />
      <circle cx="318" cy="186" r="9" fill="none" strokeWidth="2" style={{ stroke: "var(--bd-metal)" }} />
      <circle cx="346" cy="186" r="9" fill="none" strokeWidth="2" style={{ stroke: "var(--bd-metal)" }} />
      <path d="M318 186 L326 172 L338 172 L346 186 M326 172 L332 186 L338 172" fill="none" strokeWidth="2" strokeLinecap="round" style={{ stroke: "var(--bd-accent-1)" }} />
      <Shadow cx={332} cy={196} rx={24} />

      {/* a parked car on the road */}
      <rect x="32" y="206" width="92" height="22" rx="8" style={fill("bd-accent-2")} />
      <path d="M48 206 L58 192 L100 192 L110 206 Z" style={fill("bd-accent-2")} />
      <path d="M52 206 L60 195 L78 195 L78 206 Z M82 206 L82 195 L98 195 L106 206 Z" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      <circle cx="54" cy="228" r="7" style={fill("bd-wood-2")} />
      <circle cx="104" cy="228" r="7" style={fill("bd-wood-2")} />
      <rect x="116" y="214" width="6" height="5" rx="1" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" }} />
    </g>
  );
}

const GLASS = { fill: "#dfe9ef", opacity: 0.85 } as const;
