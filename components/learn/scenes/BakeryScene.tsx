import { SceneWindow } from "./SceneWindow";
import { Boards, fill, Glow, LAMP_LIT, PendantLamp, Shadow, SignText } from "./scene-parts";

const CRUST = ["bd-wood", "bd-accent-3", "bd-wood-2"];

function Pretzel({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g>
      <path d={`M${cx - 7} ${cy + 5} Q${cx - 12} ${cy - 8} ${cx - 2} ${cy - 7} Q${cx} ${cy - 3} ${cx} ${cy + 1} Q${cx} ${cy - 3} ${cx + 2} ${cy - 7} Q${cx + 12} ${cy - 8} ${cx + 7} ${cy + 5} Q${cx} ${cy + 11} ${cx - 7} ${cy + 5} Z`} fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: "var(--bd-wood-2)" }} />
    </g>
  );
}

/** A bakery: a lit sign over the window, shelves of loaves and baskets of rolls and pretzels with price tags, a glass display of cakes and pastries, a till, a bread slicer, scales and pendant lamps. */
export function BakeryScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="104" width="400" height="68" style={{ fill: "var(--bd-accent-3)", opacity: 0.12 }} />
      {/* wall tiles */}
      {Array.from({ length: 4 }, (_, r) =>
        Array.from({ length: 20 }, (_, c) => (
          <rect key={`${r}-${c}`} x={c * 20 + (r % 2) * 10 - 10} y={104 + r * 16} width="19" height="15" rx="1.5" style={{ fill: "var(--bd-paper)", opacity: 0.28 }} />
        )),
      )}
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <Boards />

      {/* the sign, lit */}
      <rect x="156" y="12" width="92" height="22" rx="6" style={fill("bd-wood-2")} />
      <rect x="161" y="16" width="82" height="14" rx="4" style={LAMP_LIT} />
      <Glow cx={202} cy={24} r={54} strength={0.5} />
      <SignText x={202} y={27} size={11} fillColour="var(--bd-wood-2)">Bäckerei</SignText>

      {/* shelves of bread, with baguettes standing in a basket */}
      <rect x="10" y="40" width="136" height="132" rx="3" style={fill("bd-wood")} />
      <rect x="14" y="44" width="128" height="124" style={{ fill: "var(--bd-wall)", opacity: 0.4 }} />
      {[78, 118].map((y, row) => (
        <g key={y}>
          {Array.from({ length: 4 }, (_, i) => (
            <g key={i}>
              <ellipse cx={34 + i * 30} cy={y - 8} rx="13" ry={row === 1 ? 7 : 10} style={fill(CRUST[(i + row) % 3])} />
              <path d={`M${28 + i * 30} ${y - 12} l5 5 M${35 + i * 30} ${y - 14} l5 6`} fill="none" strokeWidth="1.2" strokeLinecap="round" style={{ stroke: "var(--bd-wood-2)", opacity: 0.7 }} />
            </g>
          ))}
          <rect x="16" y={y} width="124" height="4" rx="1.5" style={fill("bd-wood-2")} />
        </g>
      ))}
      <rect x="22" y="132" width="50" height="34" rx="3" style={fill("bd-wood-2")} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={26 + i * 11} y={106 + (i % 2) * 4} width="8" height="32" rx="4" style={fill(CRUST[i % 3])} />
      ))}
      <rect x="82" y="132" width="52" height="34" rx="3" style={fill("bd-wood-2")} />
      {[0, 1, 2, 3, 4].map((i) => (
        <ellipse key={i} cx={92 + i * 9} cy="132" rx="6" ry="5" style={fill(CRUST[(i + 1) % 3])} />
      ))}
      <rect x="84" y="146" width="48" height="12" rx="1" style={fill("bd-paper")} />
      <SignText x={108} y={155} size={7} fillColour="var(--bd-wood-2)">Brötchen</SignText>

      {/* a window with pretzels on pegs */}
      <SceneWindow x={170} y={50} w={64} h={52} />
      <rect x="262" y="44" width="80" height="4" rx="2" style={fill("bd-wood-2")} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={270 + i * 18} y="48" width="1.6" height="8" style={fill("bd-metal")} />
          <Pretzel cx={271 + i * 18} cy={66} />
        </g>
      ))}
      <rect x="262" y="82" width="80" height="14" rx="2" style={fill("bd-paper")} />
      <SignText x={302} y={92} size={8} fillColour="var(--bd-wood-2)">Brezeln 1,20 €</SignText>

      {/* the counter with a glass display of cakes and pastries */}
      <rect x="164" y="140" width="236" height="32" rx="3" style={fill("bd-wood")} />
      <rect x="164" y="136" width="236" height="6" rx="2" style={fill("bd-wood-2")} />
      <rect x="176" y="100" width="154" height="36" rx="4" style={{ fill: "#dfe9ef", opacity: 0.75 }} />
      <rect x="176" y="118" width="154" height="2" style={{ fill: "var(--bd-metal)", opacity: 0.5 }} />
      {Array.from({ length: 6 }, (_, i) => (
        <g key={i}>
          <ellipse cx={192 + i * 24} cy={130} rx="9" ry="6" style={fill(CRUST[i % 3])} />
          <circle cx={192 + i * 24} cy={125} r="2.4" style={{ fill: i % 2 ? "var(--bd-accent-1)" : "var(--bd-paper)" }} />
          <rect x={186 + i * 24} y="133" width="12" height="3" style={{ fill: "var(--bd-paper)" }} />
        </g>
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <g key={`u${i}`}>
          <path d={`M${184 + i * 24} 118 L${200 + i * 24} 118 L${196 + i * 24} 108 L${188 + i * 24} 108 Z`} style={fill(["bd-accent-1", "bd-accent-3", "bd-accent-2"][i % 3])} />
        </g>
      ))}
      <rect x="342" y="106" width="30" height="30" rx="3" style={fill("bd-metal")} />
      <rect x="346" y="110" width="22" height="9" rx="1.5" style={{ fill: "var(--bd-lamp-colour)", opacity: 0.85 }} />
      <rect x="348" y="124" width="18" height="5" rx="1" style={fill("bd-paper")} />
      <rect x="378" y="120" width="18" height="16" rx="2" style={fill("bd-accent-1")} />
      <rect x="380" y="114" width="14" height="6" rx="2" style={fill("bd-paper")} />
      <Shadow cx={282} cy={174} rx={120} />

      <PendantLamp x={96} drop={22} shade="bd-accent-3" width={28} />
      <PendantLamp x={314} drop={22} shade="bd-accent-3" width={28} />
    </g>
  );
}
