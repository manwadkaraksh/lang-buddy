import { CeilingTube, Downlight, fill, Plant, Shadow, SignText, Skirting } from "./scene-parts";

/** A salon chair: a padded seat and back on a round pump base. */
function SalonChair({ x, base = 178 }: { x: number; base?: number }) {
  return (
    <g>
      <Shadow cx={x} cy={base + 2} rx={22} />
      <ellipse cx={x} cy={base} rx="18" ry="3.6" style={fill("bd-metal")} />
      <rect x={x - 3} y={base - 22} width="6" height="22" style={fill("bd-metal")} />
      <rect x={x - 18} y={base - 34} width="36" height="12" rx="5" style={fill("bd-accent-1")} />
      <rect x={x - 15} y={base - 72} width="30" height="40" rx="8" style={fill("bd-accent-1")} />
      <rect x={x - 11} y={base - 68} width="22" height="30" rx="6" style={{ fill: "#fff", opacity: 0.12 }} />
      <rect x={x - 22} y={base - 42} width="6" height="14" rx="3" style={fill("bd-accent-1")} />
      <rect x={x + 16} y={base - 42} width="6" height="14" rx="3" style={fill("bd-accent-1")} />
    </g>
  );
}

/** A big mirror with a row of small round lights. */
function Mirror({ x, y = 50, w = 78, h = 92 }: { x: number; y?: number; w?: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx="8" style={fill("bd-wood-2")} />
      <rect x={x + 5} y={y + 5} width={w - 10} height={h - 10} rx="5" style={{ fill: "#dfe9ef" }} />
      <path d={`M${x + 14} ${y + 26} L${x + 30} ${y + 10} M${x + 18} ${y + 40} L${x + 44} ${y + 14}`} strokeWidth="3" strokeLinecap="round" style={{ stroke: "#fff", opacity: 0.6 }} />
      {[0.2, 0.4, 0.6, 0.8].map((k) => (
        <circle key={k} cx={x + w * k} cy={y - 4} r="3" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(0.55 + var(--bd-lamp-o) * 0.45)" }} />
      ))}
    </g>
  );
}

/** A hair salon: two mirrors with lights and salon chairs, a shelf of bottles, a hairdryer, the salon sign, a sink and a plant. */
export function HairdresserScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {Array.from({ length: 4 }, (_, row) =>
        Array.from({ length: 13 }, (_, col) => (
          <rect key={`${row}-${col}`} x={col * 32} y={172 + row * 17} width="32" height="17" style={{ fill: (row + col) % 2 ? "#000" : "#fff", opacity: 0.06 }} />
        )),
      )}
      <Skirting />
      <CeilingTube x={200} y={8} w={80} />
      <Downlight x={60} y={10} />
      <Downlight x={340} y={10} />

      <rect x="150" y="20" width="100" height="18" rx="4" style={fill("bd-accent-2")} />
      <SignText x={200} y={33} size={11}>Salon Nina</SignText>

      <Mirror x={46} />
      <Mirror x={276} />
      {/* a counter under each mirror with combs and a spray bottle */}
      <rect x="40" y="144" width="90" height="5" rx="2" style={fill("bd-wood")} />
      <rect x="270" y="144" width="90" height="5" rx="2" style={fill("bd-wood")} />
      <rect x="54" y="136" width="5" height="8" rx="1" style={fill("bd-accent-2")} />
      <rect x="62" y="141" width="18" height="3" rx="1" style={fill("bd-metal")} />
      <rect x="336" y="134" width="6" height="10" rx="1.5" style={fill("bd-accent-3")} />
      <SalonChair x={85} />
      <SalonChair x={315} />

      {/* the shelf with bottles and the hairdryer on a hook */}
      <rect x="160" y="70" width="80" height="4" rx="1" style={fill("bd-wood-2")} />
      <rect x="160" y="100" width="80" height="4" rx="1" style={fill("bd-wood-2")} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={`a${i}`} x={164 + i * 13} y={56 + (i % 2) * 3} width="8" height={14 - (i % 2) * 3} rx="2" style={fill(["bd-accent-1", "bd-accent-2", "bd-accent-3"][i % 3])} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={`b${i}`} x={168 + i * 14} y={88 + (i % 2) * 2} width="9" height={12 - (i % 2) * 2} rx="2" style={fill(["bd-paper", "bd-accent-2", "bd-accent-1"][i % 3])} />
      ))}
      <circle cx="232" cy="116" r="2" style={fill("bd-metal")} />
      <path d="M224 122 L244 122 Q250 128 244 134 L232 134 L230 146 L224 146 L226 134 Q220 128 224 122 Z" style={fill("bd-metal")} />

      {/* the wash basin */}
      <rect x="170" y="140" width="60" height="10" rx="4" style={fill("bd-paper")} />
      <rect x="196" y="150" width="8" height="22" style={fill("bd-metal")} />
      <path d="M196 140 Q196 130 206 130" strokeWidth="2.4" fill="none" style={{ stroke: "var(--bd-metal)" }} />

      <Plant x={384} base={176} h={34} pot="bd-accent-3" />
    </g>
  );
}
