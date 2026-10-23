import { SceneWindow } from "./SceneWindow";
import { CeilingTube, fill, LAMP_LIT, Plant, Shadow, SignText, Skirting, WallClock } from "./scene-parts";

function Chair({ x, tone = "bd-accent-2" }: { x: number; tone?: string }) {
  return (
    <g>
      <rect x={x} y="128" width="40" height="30" rx="5" style={fill(tone)} />
      <rect x={x + 4} y="132" width="32" height="20" rx="3" style={{ fill: "#fff", opacity: 0.12 }} />
      <rect x={x - 3} y="152" width="46" height="10" rx="4" style={fill(tone)} />
      <rect x={x + 5} y="162" width="4" height="12" style={fill("bd-metal")} />
      <rect x={x + 31} y="162" width="4" height="12" style={fill("bd-metal")} />
      <Shadow cx={x + 20} cy={174} rx={22} />
    </g>
  );
}

/** A waiting room (Bürgeramt, doctor, bank): ceiling lights, a window, a notice board and posters, a ticket machine with a "take a number" sign, a row of chairs, a magazine table, a water dispenser, a clock, a plant, and a reception hatch labelled Anmeldung with a number display. */
export function WaitingRoomScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {Array.from({ length: 3 }, (_, row) =>
        Array.from({ length: 12 }, (_, col) => (
          <rect key={`${row}-${col}`} x={col * 36 - (row % 2) * 18} y={176 + row * 18} width="34" height="16" style={{ fill: "var(--bd-paper)", opacity: (row + col) % 2 ? 0.16 : 0.05 }} />
        )),
      )}
      <Skirting />
      <rect width="400" height="14" style={{ fill: "var(--bd-paper)", opacity: 0.7 }} />
      {[60, 200, 340].map((x) => (
        <CeilingTube key={x} x={x} y={14} w={52} />
      ))}

      {/* the window and a clock */}
      <SceneWindow x={26} y={38} w={70} h={62} />
      <WallClock cx={132} cy={54} r={12} hour={[3, -3]} minute={[0, -8]} />

      {/* a notice board with posters */}
      <rect x="152" y="40" width="64" height="48" rx="3" style={fill("bd-wood")} />
      <rect x="156" y="44" width="56" height="40" style={{ fill: "var(--bd-accent-2)", opacity: 0.4 }} />
      <rect x="160" y="48" width="20" height="16" style={fill("bd-paper")} />
      <rect x="184" y="49" width="24" height="12" style={{ fill: "var(--bd-accent-3)" }} />
      <rect x="162" y="68" width="14" height="12" style={fill("bd-paper")} />
      <rect x="182" y="66" width="26" height="14" style={fill("bd-paper")} />
      <circle cx="170" cy="49" r="1.6" style={fill("bd-accent-1")} />
      <rect x="164" y="52" width="12" height="1.6" style={{ fill: "var(--bd-metal)", opacity: 0.6 }} />
      <rect x="164" y="56" width="10" height="1.6" style={{ fill: "var(--bd-metal)", opacity: 0.6 }} />

      {/* the reception hatch, its sign and the number display */}
      <rect x="236" y="62" width="150" height="74" rx="3" style={fill("bd-wall")} />
      <rect x="236" y="62" width="150" height="74" rx="3" fill="none" strokeWidth="3" style={{ stroke: "var(--bd-wood-2)" }} />
      <rect x="248" y="72" width="126" height="44" rx="2" style={GLASS_STYLE} />
      <rect x="296" y="76" width="30" height="36" rx="2" style={{ fill: "var(--bd-wall)", opacity: 0.35 }} />
      <rect x="252" y="118" width="40" height="4" rx="2" style={fill("bd-wood-2")} />
      <rect x="268" y="44" width="86" height="16" rx="3" style={fill("bd-accent-2")} />
      <SignText x={311} y={56} size={10}>Anmeldung</SignText>
      <rect x="298" y="26" width="50" height="14" rx="3" style={fill("bd-metal")} />
      <rect x="302" y="29" width="42" height="8" rx="2" style={LAMP_LIT} />
      <SignText x={323} y={36} size={7.5} fillColour="#4a3d1c">A217</SignText>
      <rect x="240" y="136" width="142" height="36" rx="3" style={fill("bd-wood")} />
      <rect x="240" y="132" width="142" height="7" rx="2" style={fill("bd-wood-2")} />
      <rect x="262" y="118" width="30" height="14" rx="2" style={fill("bd-metal")} />
      <rect x="352" y="122" width="22" height="10" rx="1.5" style={fill("bd-paper")} />
      <Shadow cx={311} cy={173} rx={72} />

      {/* the ticket machine: take a number */}
      <rect x="360" y="112" width="30" height="60" rx="4" style={fill("bd-accent-1")} />
      <rect x="364" y="116" width="22" height="10" rx="2" style={{ fill: "var(--bd-lamp-colour)", opacity: 0.9 }} />
      <SignText x={375} y={134} size={6}>Nummer</SignText>
      <rect x="368" y="140" width="14" height="4" rx="1" style={fill("bd-metal")} />
      <rect x="371" y="143" width="8" height="8" style={fill("bd-paper")} />
      <Shadow cx={375} cy={173} rx={18} />

      {/* a row of chairs, a side table with magazines and a plant */}
      <Chair x={40} />
      <Chair x={84} />
      <Chair x={128} tone="bd-accent-1" />
      <rect x="176" y="146" width="40" height="5" rx="2" style={fill("bd-wood")} />
      <rect x="180" y="151" width="4" height="22" style={fill("bd-wood-2")} />
      <rect x="208" y="151" width="4" height="22" style={fill("bd-wood-2")} />
      <rect x="182" y="140" width="22" height="6" rx="1" style={fill("bd-accent-1")} />
      <rect x="188" y="136" width="22" height="6" rx="1" style={fill("bd-accent-3")} />
      <Shadow cx={196} cy={174} rx={26} />
      <Plant x={16} base={172} h={30} pot="bd-accent-1" />

      {/* a water dispenser */}
      <rect x="226" y="118" width="20" height="54" rx="3" style={fill("bd-paper")} />
      <rect x="228" y="100" width="16" height="20" rx="7" style={{ fill: "#bcd6e6", opacity: 0.9 }} />
      <rect x="231" y="134" width="10" height="4" rx="1" style={fill("bd-accent-2")} />
      <rect x="230" y="146" width="12" height="6" rx="1" style={{ fill: "var(--bd-metal)", opacity: 0.5 }} />
      <Shadow cx={236} cy={173} rx={14} />
    </g>
  );
}

const GLASS_STYLE = { fill: "#dfe9ef", opacity: 0.8 } as const;
