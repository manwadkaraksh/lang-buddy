import { CeilingTube, fill, Plant, Shadow, SignText, Skirting, WallClock } from "./scene-parts";

/** A hospital corridor: the nurses' station with its sign and computer, a ward door with a small window, a handrail, a hand-sanitiser dispenser, waiting chairs, a clock and a plant. */
export function HospitalScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* a coloured band along the wall and the handrail */}
      <rect y="126" width="400" height="14" style={{ fill: "var(--bd-accent-2)", opacity: 0.35 }} />
      <rect y="120" width="400" height="5" rx="2" style={fill("bd-wood")} />
      {[30, 130, 230, 330].map((x) => (
        <rect key={x} x={x} y="124" width="3" height="6" style={fill("bd-metal")} />
      ))}
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <rect y="172" width="400" height="68" style={{ fill: "#fff", opacity: 0.08 }} />
      <path d="M0 206 L400 206" strokeWidth="3" style={{ stroke: "var(--bd-accent-2)", opacity: 0.5 }} />
      <Skirting />
      <CeilingTube x={110} y={8} />
      <CeilingTube x={290} y={8} />

      {/* the ward door with its number and a small window */}
      <rect x="20" y="60" width="62" height="112" rx="2" style={fill("bd-paper")} />
      <rect x="20" y="60" width="62" height="112" rx="2" fill="none" strokeWidth="3" style={{ stroke: "var(--bd-metal)" }} />
      <rect x="40" y="74" width="22" height="30" rx="2" style={{ fill: "#dfe9ef", opacity: 0.8 }} />
      <rect x="66" y="118" width="10" height="3" rx="1.5" style={fill("bd-metal")} />
      <rect x="30" y="44" width="42" height="12" rx="2" style={fill("bd-metal")} />
      <SignText x={51} y={53} size={8}>Zimmer 12</SignText>

      {/* the nurses' station */}
      <rect x="188" y="40" width="132" height="18" rx="3" style={fill("bd-accent-2")} />
      <SignText x={254} y={53} size={10}>Station 4B</SignText>
      <Shadow cx={254} cy={176} rx={70} />
      <rect x="194" y="120" width="120" height="10" rx="3" style={fill("bd-wood")} />
      <rect x="198" y="130" width="112" height="44" style={fill("bd-paper")} />
      <rect x="198" y="130" width="112" height="8" style={{ fill: "#000", opacity: 0.06 }} />
      <rect x="276" y="96" width="30" height="22" rx="2" style={fill("bd-metal")} />
      <rect x="279" y="99" width="24" height="16" rx="1" style={{ fill: "#dfe9ef" }} />
      <rect x="288" y="118" width="6" height="3" style={fill("bd-metal")} />
      <rect x="210" y="112" width="18" height="8" rx="1" style={fill("bd-accent-3")} />
      <rect x="232" y="114" width="10" height="6" rx="1" style={fill("bd-paper")} />

      {/* the hand-sanitiser dispenser */}
      <rect x="110" y="80" width="14" height="24" rx="3" style={fill("bd-paper")} />
      <rect x="110" y="80" width="14" height="24" rx="3" fill="none" strokeWidth="1.2" style={{ stroke: "var(--bd-metal)" }} />
      <rect x="114" y="104" width="6" height="4" rx="1" style={fill("bd-metal")} />
      <rect x="113" y="86" width="8" height="8" rx="1" style={fill("bd-accent-2")} />

      <WallClock cx={150} cy={58} r={11} hour={[5, 3]} minute={[0, -7]} />

      {/* two chairs for visitors */}
      {[346, 374].map((x) => (
        <g key={x}>
          <Shadow cx={x} cy={178} rx={12} ry={2.4} />
          <rect x={x - 11} y="136" width="22" height="20" rx="4" style={fill("bd-accent-1")} />
          <rect x={x - 12} y="156" width="24" height="6" rx="2" style={fill("bd-accent-1")} />
          <path d={`M${x - 10} 162 L${x - 10} 178 M${x + 10} 162 L${x + 10} 178`} strokeWidth="2" style={{ stroke: "var(--bd-metal)" }} />
        </g>
      ))}
      <Plant x={160} base={176} h={30} pot="bd-accent-3" />
    </g>
  );
}
