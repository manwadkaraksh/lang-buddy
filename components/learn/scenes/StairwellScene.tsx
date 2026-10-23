import { SceneWindow } from "./SceneWindow";
import { fill, Glow, LAMP_LIT, PendantLamp, Plant, Shadow, SignText, Skirting } from "./scene-parts";

/** The stairwell: a flat door with a doormat and a name plate, a notice board with the house rules, mailboxes, a window with a radiator, steps with a handrail, an umbrella stand, a plant and a hanging lamp. */
export function StairwellScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* a painted band along the lower wall */}
      <rect y="122" width="400" height="50" style={{ fill: "var(--bd-wood-2)", opacity: 0.18 }} />
      <rect y="120" width="400" height="3" style={{ fill: "var(--bd-paper)", opacity: 0.6 }} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {/* floor tiles */}
      {Array.from({ length: 3 }, (_, row) =>
        Array.from({ length: 12 }, (_, col) => (
          <rect key={`${row}-${col}`} x={col * 36 - (row % 2) * 18} y={176 + row * 18} width="34" height="16" rx="1.5" style={{ fill: "var(--bd-paper)", opacity: (row + col) % 2 ? 0.18 : 0.06 }} />
        )),
      )}
      <Skirting y={166} />

      {/* the flat door: panels, a spy hole, a handle, a name plate and a doormat */}
      <rect x="30" y="46" width="78" height="128" rx="4" style={fill("bd-wood")} />
      <rect x="40" y="58" width="58" height="46" rx="2" style={fill("bd-wood-2")} />
      <rect x="40" y="112" width="58" height="50" rx="2" style={fill("bd-wood-2")} />
      <circle cx="98" cy="116" r="3.2" style={fill("bd-metal")} />
      <rect x="95" y="120" width="8" height="2.5" rx="1" style={fill("bd-metal")} />
      <circle cx="69" cy="72" r="2" style={fill("bd-metal")} />
      <rect x="48" y="32" width="42" height="12" rx="2" style={fill("bd-paper")} />
      <SignText x={69} y={41} size={7} fillColour="var(--bd-wood-2)">Brooks</SignText>
      <rect x="32" y="174" width="74" height="9" rx="3" style={fill("bd-accent-2")} />
      <SignText x={69} y={181} size={6.5}>Willkommen</SignText>

      {/* a notice board with the house rules and the mailboxes below it */}
      <rect x="112" y="48" width="56" height="44" rx="3" style={fill("bd-wood")} />
      <rect x="116" y="52" width="48" height="36" style={{ fill: "var(--bd-accent-2)", opacity: 0.45 }} />
      <rect x="119" y="55" width="42" height="14" style={fill("bd-paper")} />
      <SignText x={140} y={64} size={6.5} fillColour="var(--bd-wood-2)">Hausordnung</SignText>
      <rect x="121" y="72" width="16" height="12" style={fill("bd-paper")} />
      <rect x="140" y="73" width="20" height="14" style={{ fill: "var(--bd-accent-3)", opacity: 0.9 }} />
      <rect x="112" y="98" width="56" height="42" rx="3" style={fill("bd-metal")} />
      {[0, 1].map((r) =>
        [0, 1, 2].map((c) => (
          <g key={`${r}${c}`}>
            <rect x={116 + c * 17} y={101 + r * 19} width="15" height="16" rx="1.5" style={fill(r === 0 && c === 1 ? "bd-accent-3" : "bd-accent-1")} />
            <rect x={118 + c * 17} y={104 + r * 19} width="11" height="4" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
            <rect x={121 + c * 17} y={111 + r * 19} width="5" height="1.6" style={{ fill: "var(--bd-wood-2)", opacity: 0.7 }} />
          </g>
        )),
      )}

      {/* an umbrella stand by the door */}
      <rect x="114" y="150" width="14" height="22" rx="3" style={fill("bd-accent-2")} />
      <path d="M118 150 L124 128" strokeWidth="2.5" strokeLinecap="round" style={{ stroke: "var(--bd-wood-2)" }} />
      <path d="M118 128 Q124 118 130 128 Z" style={fill("bd-accent-1")} />
      <Shadow cx={121} cy={173} rx={11} />

      {/* the window above a radiator */}
      <SceneWindow x={178} y={40} w={44} h={54} />
      <rect x="176" y="136" width="48" height="30" rx="2" style={fill("bd-paper")} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={179 + i * 7.6} y="139" width="5" height="24" rx="2" style={{ fill: "var(--bd-metal)", opacity: 0.35 }} />
      ))}
      <rect x="176" y="136" width="48" height="3" rx="1.5" style={fill("bd-metal")} />

      {/* steps rising to the right, with a handrail */}
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={236 + i * 33} y={172 - (i + 1) * 22} width={400 - (236 + i * 33)} height={(i + 1) * 22} style={fill(i % 2 ? "bd-wood" : "bd-wood-2")} />
          <rect x={236 + i * 33} y={172 - (i + 1) * 22} width={400 - (236 + i * 33)} height="3" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
        </g>
      ))}
      <path d="M230 138 L400 30" style={{ stroke: "var(--bd-metal)", strokeWidth: 3.5, fill: "none", strokeLinecap: "round" }} />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 252 + i * 33;
        const railY = 138 - ((x - 230) * 108) / 170;
        const stepTop = 172 - (i + 1) * 22;
        return <path key={i} d={`M${x} ${railY} L${x} ${stepTop}`} style={{ stroke: "var(--bd-metal)", strokeWidth: 1.6, fill: "none" }} />;
      })}
      <Plant x={212} base={172} h={30} pot="bd-accent-1" />
      <Shadow cx={290} cy={174} rx={50} />

      {/* a hanging lamp, and a sconce by the door */}
      <PendantLamp x={150} drop={24} shade="bd-wood-2" width={28} />
      <rect x="14" y="70" width="8" height="14" rx="3" style={fill("bd-metal")} />
      <Glow cx={18} cy={78} r={26} strength={0.4} />
      <rect x="12" y="72" width="12" height="9" rx="3" style={LAMP_LIT} />
    </g>
  );
}
