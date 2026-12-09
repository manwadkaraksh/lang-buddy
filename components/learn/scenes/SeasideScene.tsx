import { fill, Shadow, SignText } from "./scene-parts";

/** A Strandkorb: the roofed wicker beach chair of the German coast, with a striped canopy. */
function Strandkorb({ x, base = 186, stripe = "bd-accent-2" }: { x: number; base?: number; stripe?: string }) {
  return (
    <g>
      <Shadow cx={x + 24} cy={base + 2} rx={30} />
      <path d={`M${x} ${base} L${x} ${base - 50} Q${x + 24} ${base - 74} ${x + 48} ${base - 50} L${x + 48} ${base} Z`} style={fill("bd-wood")} />
      <path d={`M${x + 4} ${base - 52} Q${x + 24} ${base - 70} ${x + 44} ${base - 52} L${x + 44} ${base - 30} L${x + 4} ${base - 30} Z`} style={fill("bd-paper")} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={x + 8 + i * 9} y={base - 62 + (i === 0 || i === 3 ? 6 : 0)} width="4.5" height={32 - (i === 0 || i === 3 ? 6 : 0)} style={fill(stripe)} />
      ))}
      <rect x={x + 4} y={base - 30} width="40" height="8" rx="2" style={fill("bd-wood-2")} />
      {Array.from({ length: 6 }, (_, i) => (
        <rect key={i} x={x + 2} y={base - 46 + i * 8} width="44" height="1" style={{ fill: "#000", opacity: 0.1 }} />
      ))}
    </g>
  );
}

/** The Baltic Sea on Rügen: the sky, white chalk cliffs with beech trees, the sea with small waves, a wooden pier, a sandy beach with two Strandkörbe, a sign for Binz and gulls. Outdoors. */
export function SeasideScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-sky")} />
      <g style={{ transform: "translate(calc(250px + var(--bd-sun-x) * 3), calc(36px + var(--bd-sun-y) * 2))", opacity: "var(--bd-sun-o)" }}>
        <circle r="15" style={fill("bd-sun")} />
      </g>
      <g style={{ transform: "translate(290px, 40px)", opacity: "var(--bd-moon-o)" }}>
        <circle r="12" style={{ fill: "#f4f1e4" }} />
        <circle cx="5" cy="-4" r="10" style={fill("bd-sky")} />
      </g>
      {[[60, 22], [150, 40], [210, 14], [340, 30]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" style={{ fill: "#fff", opacity: "calc(var(--bd-moon-o) * 0.9)" }} />
      ))}
      <g style={{ opacity: "calc(1 - var(--bd-moon-o) * 0.75)" }}>
        <ellipse cx="110" cy="38" rx="24" ry="6" style={{ fill: "#fff", opacity: 0.8 }} />
        <ellipse cx="124" cy="33" rx="14" ry="6" style={{ fill: "#fff", opacity: 0.8 }} />
      </g>

      {/* the sea, darker towards the horizon, with a few waves */}
      <rect y="110" width="400" height="80" style={fill("bd-accent-2")} />
      <rect y="110" width="400" height="20" style={{ fill: "#000", opacity: 0.12 }} />
      {[[30, 140], [120, 152], [220, 136], [300, 160], [80, 170], [360, 146]].map(([x, y]) => (
        <path key={`${x}-${y}`} d={`M${x} ${y} q6 -4 12 0 q6 4 12 0`} strokeWidth="1.4" fill="none" strokeLinecap="round" style={{ stroke: "#fff", opacity: 0.55 }} />
      ))}

      {/* the white chalk cliffs with trees on top */}
      <path d="M0 64 L60 58 L96 70 L122 110 L0 110 Z" style={{ fill: "#f4f1e8" }} />
      <path d="M60 58 L96 70 L122 110 L104 110 L84 74 Z" style={{ fill: "#000", opacity: 0.08 }} />
      <path d="M20 110 L30 80 M50 110 L56 76 M78 110 L80 84" strokeWidth="1" style={{ stroke: "#000", opacity: 0.08 }} />
      {[[8, 56, 12], [28, 52, 14], [50, 52, 12], [70, 58, 11], [88, 64, 9]].map(([x, y, r]) => (
        <circle key={x} cx={x} cy={y} r={r} style={fill("bd-plant")} />
      ))}

      {/* the pier */}
      <rect x="270" y="118" width="130" height="6" style={fill("bd-wood")} />
      {[278, 300, 322, 344, 366, 388].map((x) => (
        <rect key={x} x={x} y="124" width="3" height="18" style={fill("bd-wood-2")} />
      ))}
      <rect x="270" y="110" width="130" height="2" style={fill("bd-wood-2")} />

      {/* the beach */}
      <path d="M0 184 Q120 172 240 180 T400 176 L400 240 L0 240 Z" style={fill("bd-floor")} />
      <path d="M0 184 Q120 172 240 180 T400 176" strokeWidth="3" fill="none" style={{ stroke: "#fff", opacity: 0.6 }} />
      {[[40, 210], [140, 226], [260, 214], [340, 230], [200, 200]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.4" style={{ fill: "#000", opacity: 0.1 }} />
      ))}
      <Strandkorb x={24} base={200} />
      <Strandkorb x={312} base={204} stripe="bd-accent-1" />

      {/* a signpost to the beach at Binz */}
      <rect x="254" y="160" width="3" height="40" style={fill("bd-wood-2")} />
      <rect x="236" y="154" width="40" height="12" rx="2" style={fill("bd-wood")} />
      <SignText x={256} y={163} size={8}>Binz</SignText>

      {/* two gulls */}
      {[[170, 70], [196, 84]].map(([x, y]) => (
        <path key={x} d={`M${x} ${y} q5 -5 10 0 q5 -5 10 0`} strokeWidth="1.6" fill="none" strokeLinecap="round" style={{ stroke: "var(--bd-metal)" }} />
      ))}
    </g>
  );
}
