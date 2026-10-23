import { SceneWindow } from "./SceneWindow";
import { CeilingTube, fill, Glow, LAMP_LIT, Plant, Shadow, SignText, Skirting, WallClock } from "./scene-parts";

const PANEL = "bd-accent-2";

/** A swivel desk chair seen from the front: a backrest, a seat, a gas-lift pole and a five-spoke base on wheels. */
function DeskChair({ x, base = 176, tone = "bd-wood-2" }: { x: number; base?: number; tone?: string }) {
  return (
    <g>
      <Shadow cx={x} cy={base + 3} rx={20} />
      <path d={`M${x - 15} ${base - 56} Q${x} ${base - 62} ${x + 15} ${base - 56} L${x + 13} ${base - 32} L${x - 13} ${base - 32} Z`} style={fill(tone)} />
      <path d={`M${x - 11} ${base - 52} Q${x} ${base - 56} ${x + 11} ${base - 52} L${x + 9} ${base - 38} L${x - 9} ${base - 38} Z`} style={{ fill: "#fff", opacity: 0.1 }} />
      <rect x={x - 17} y={base - 30} width="34" height="8" rx="4" style={fill(tone)} />
      <rect x={x - 2} y={base - 22} width="4" height="14" style={fill("bd-metal")} />
      <path d={`M${x} ${base - 8} L${x - 18} ${base - 3} M${x} ${base - 8} L${x + 18} ${base - 3} M${x} ${base - 8} L${x - 8} ${base} M${x} ${base - 8} L${x + 8} ${base}`} fill="none" strokeWidth="2.4" strokeLinecap="round" style={{ stroke: "var(--bd-metal)" }} />
      {[-18, -8, 8, 18].map((dx) => (
        <circle key={dx} cx={x + dx} cy={base - 1 + (Math.abs(dx) === 8 ? 1 : 0)} r="2.2" style={fill("bd-wood-2")} />
      ))}
    </g>
  );
}

/** A monitor on a stand, showing a few lines of text. */
function Monitor({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <rect x={x} y={y} width="44" height="32" rx="3" style={fill("bd-metal")} />
      <rect x={x + 3} y={y + 3} width="38" height="25" rx="1.5" style={{ fill: "#dfe9ef" }} />
      <rect x={x + 6} y={y + 8} width="18" height="2.2" style={{ fill: "var(--bd-metal)", opacity: 0.7 }} />
      <rect x={x + 6} y={y + 13} width="28" height="2.2" style={{ fill: "var(--bd-metal)", opacity: 0.5 }} />
      <rect x={x + 6} y={y + 18} width="22" height="2.2" style={{ fill: "var(--bd-accent-2)", opacity: 0.7 }} />
      <rect x={x + 18} y={y + 32} width="8" height="6" style={fill("bd-metal")} />
      <rect x={x + 10} y={y + 37} width="24" height="2.5" rx="1" style={fill("bd-metal")} />
    </g>
  );
}

/** A cubicle: low fabric partitions with a pinboard, a desk with a drawer unit, a monitor, a keyboard, a mug and a phone. */
function Cubicle({ x, w, flip = false }: { x: number; w: number; flip?: boolean }) {
  const sideX = flip ? x : x + w - 7;
  return (
    <g>
      <rect x={x} y="88" width={w} height="86" style={{ ...fill(PANEL), opacity: 0.92 }} />
      <rect x={x} y="88" width={w} height="5" style={fill("bd-metal")} />
      <rect x={sideX} y="88" width="7" height="86" style={{ fill: "#000", opacity: 0.18 }} />
      <rect x={sideX} y="88" width="7" height="5" style={fill("bd-metal")} />
      {/* a pinboard with notes and a photo */}
      <rect x={flip ? x + 14 : x + 10} y="98" width="30" height="24" rx="2" style={{ fill: "var(--bd-accent-1)", opacity: 0.55 }} />
      <rect x={flip ? x + 18 : x + 14} y="102" width="9" height="8" style={fill("bd-paper")} />
      <rect x={flip ? x + 29 : x + 25} y="103" width="9" height="11" style={fill("bd-accent-3")} />
      <circle cx={flip ? x + 22 : x + 18} cy="102" r="1.3" style={fill("bd-accent-1")} />
      {/* the desk, a drawer unit and the things on it */}
      <rect x={x + 4} y="148" width={w - 11} height="5" rx="2" style={fill("bd-wood")} />
      <rect x={x + 8} y="153" width="22" height="20" rx="1.5" style={fill("bd-wood-2")} />
      <rect x={x + 8} y="153" width="22" height="9" rx="1.5" style={{ fill: "#000", opacity: 0.07 }} />
      <rect x={x + 16} y="156" width="6" height="2" rx="1" style={fill("bd-metal")} />
      <rect x={x + 16} y="165" width="6" height="2" rx="1" style={fill("bd-metal")} />
      <rect x={x + w - 14} y="153" width="3" height="20" style={fill("bd-wood-2")} />
      <Monitor x={x + w / 2 - 22} y={108} />
      <rect x={x + w / 2 - 16} y="145" width="30" height="3.4" rx="1.5" style={fill("bd-paper")} />
      <rect x={x + 8} y="139" width="8" height="9" rx="2" style={{ fill: "#fff" }} />
      <rect x={x + w - 24} y="141" width="14" height="7" rx="2" style={fill("bd-metal")} />
      <Shadow cx={x + w / 2} cy={174} rx={w / 2} />
    </g>
  );
}

/** An open-plan office: ceiling panel lights, a window with blinds, two cubicles with partitions and pinboards, a shared desk with two monitors and swivel chairs, a whiteboard, a filing cabinet with a printer, a clock, a plant and the door to the Teeküche. */
export function OfficeScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* the carpet tiles */}
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {Array.from({ length: 4 }, (_, row) =>
        Array.from({ length: 10 }, (_, col) => (
          <rect key={`${row}-${col}`} x={col * 44 - (row % 2) * 22} y={174 + row * 17} width="42" height="15" style={{ fill: "var(--bd-wood-2)", opacity: (row + col) % 2 ? 0.1 : 0.03 }} />
        )),
      )}
      <Skirting />

      {/* the ceiling: tiles with panel lights */}
      <rect width="400" height="14" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <rect key={i} x={i * 50} y="0" width="1.5" height="14" style={{ fill: "var(--bd-metal)", opacity: 0.35 }} />
      ))}
      {[66, 200, 334].map((x) => (
        <CeilingTube key={x} x={x} y={14} w={56} />
      ))}

      {/* the window with vertical blinds, a plant on the sill */}
      <SceneWindow x={104} y={30} w={140} h={56} />
      {Array.from({ length: 14 }, (_, i) => (
        <rect key={i} x={106 + i * 9.8} y="30" width="7" height={i % 3 === 0 ? 30 : 22} style={{ fill: "var(--bd-paper)", opacity: 0.75 }} />
      ))}

      <Plant x={230} base={93} h={12} pot="bd-accent-1" />

      {/* a clock, a whiteboard with notes, and the door to the Teeküche */}
      <WallClock cx={372} cy={32} r={11} hour={[-4, -3]} minute={[1, 7]} />
      <rect x="258" y="30" width="80" height="50" rx="3" style={fill("bd-metal")} />
      <rect x="262" y="34" width="72" height="42" style={{ fill: "#f7f8f6" }} />
      <SignText x={298} y={45} size={8} fillColour="var(--bd-wood-2)">Aufgaben</SignText>
      <rect x="266" y="50" width="18" height="13" style={{ fill: "var(--bd-accent-3)" }} />
      <rect x="288" y="50" width="18" height="13" style={{ fill: "var(--bd-accent-1)", opacity: 0.85 }} />
      <rect x="310" y="50" width="18" height="13" style={{ fill: "var(--bd-accent-2)", opacity: 0.85 }} />
      <rect x="268" y="68" width="40" height="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.5 }} />
      <rect x="348" y="56" width="46" height="116" rx="2" style={fill("bd-wood")} />
      <rect x="354" y="62" width="34" height="46" rx="1.5" style={{ fill: "var(--bd-wood-2)", opacity: 0.55 }} />
      <circle cx="386" cy="124" r="2.6" style={fill("bd-metal")} />
      <rect x="350" y="44" width="42" height="10" rx="2" style={fill("bd-accent-2")} />
      <SignText x={371} y={52} size={7}>Teeküche</SignText>

      {/* the left cubicle with its chair */}
      <Cubicle x={6} w={92} />
      <DeskChair x={52} base={196} />

      {/* the shared desk in the middle: two monitors, keyboards, a lamp, papers and two chairs */}
      <rect x="112" y="150" width="130" height="7" rx="2" style={fill("bd-wood")} />
      <rect x="116" y="157" width="5" height="16" style={fill("bd-wood-2")} />
      <rect x="233" y="157" width="5" height="16" style={fill("bd-wood-2")} />
      <Monitor x={124} y={112} />
      <Monitor x={186} y={112} />
      <rect x="130" y="146" width="30" height="3.4" rx="1.5" style={fill("bd-paper")} />
      <rect x="192" y="146" width="30" height="3.4" rx="1.5" style={fill("bd-paper")} />
      <rect x="166" y="144" width="14" height="5" rx="1" style={fill("bd-accent-3")} />
      <path d="M232 150 L232 132 L222 124" style={{ fill: "none", stroke: "var(--bd-metal)", strokeWidth: 2.5, strokeLinecap: "round" }} />
      <path d="M216 120 L226 120 L224 128 L218 128 Z" style={fill("bd-metal")} />
      <Glow cx={221} cy={128} r={24} strength={0.3} />
      <ellipse cx="221" cy="125" rx="4" ry="2" style={LAMP_LIT} />
      <Shadow cx={177} cy={174} rx={72} />
      <DeskChair x={146} base={198} tone="bd-accent-2" />
      <DeskChair x={214} base={198} tone="bd-accent-2" />

      {/* the right cubicle, a filing cabinet with a printer and a plant */}
      <Cubicle x={252} w={92} flip />
      <DeskChair x={298} base={196} />
      <rect x="352" y="132" width="36" height="40" rx="2" style={fill("bd-metal")} />
      {[0, 1].map((i) => (
        <g key={i}>
          <rect x={355} y={135 + i * 18} width="30" height="15" rx="1.5" style={{ fill: "var(--bd-paper)", opacity: 0.55 }} />
          <rect x={366} y={141 + i * 18} width="8" height="2.4" rx="1" style={fill("bd-metal")} />
        </g>
      ))}
      <rect x="354" y="120" width="32" height="12" rx="2" style={fill("bd-paper")} />
      <rect x="360" y="114" width="20" height="7" rx="1" style={fill("bd-paper")} />
      <rect x="360" y="124" width="18" height="2" style={{ fill: "var(--bd-metal)", opacity: 0.6 }} />
      <Shadow cx={370} cy={174} rx={24} />
    </g>
  );
}
