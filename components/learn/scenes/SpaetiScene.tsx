import { SceneWindow } from "./SceneWindow";
import { CeilingTube, fill, Glow, LAMP_LIT, Shadow, SignText } from "./scene-parts";

const ACCENTS = ["bd-accent-1", "bd-accent-2", "bd-accent-3", "bd-plant"];

/** A shelf row: bottles, cans and snack bags standing on a board. */
function ShelfRow({ x, y, kinds }: { x: number; y: number; kinds: string }) {
  return (
    <g>
      {kinds.split("").map((k, i) => {
        const px = x + i * 12;
        if (k === "b")
          return (
            <g key={i}>
              <rect x={px} y={y - 20} width="8" height="20" rx="2.5" style={fill(ACCENTS[i % 4])} />
              <rect x={px + 2.5} y={y - 26} width="3" height="7" style={fill(ACCENTS[i % 4])} />
              <rect x={px + 1} y={y - 12} width="6" height="5" style={{ fill: "var(--bd-paper)", opacity: 0.85 }} />
            </g>
          );
        if (k === "c")
          return (
            <g key={i}>
              <rect x={px} y={y - 14} width="9" height="14" rx="1.5" style={fill(ACCENTS[(i + 1) % 4])} />
              <rect x={px} y={y - 9} width="9" height="3" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
            </g>
          );
        return (
          <g key={i}>
            <path d={`M${px} ${y} L${px + 10} ${y} L${px + 9} ${y - 18} L${px + 1} ${y - 18} Z`} style={fill(ACCENTS[(i + 2) % 4])} />
            <rect x={px + 2} y={y - 12} width="6" height="5" rx="2" style={{ fill: "var(--bd-paper)", opacity: 0.85 }} />
          </g>
        );
      })}
      <rect x={x - 3} y={y} width={kinds.length * 12 + 4} height="4" rx="1.5" style={fill("bd-wood-2")} />
    </g>
  );
}

/** A Späti: shelves of drinks and snacks, a lit sign and an open sign in the window, a drinks fridge, a stack of Pfand crates, a newspaper stand and the counter with the till and sweets. */
export function SpaetiScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {/* chequered floor */}
      {Array.from({ length: 3 }, (_, row) =>
        Array.from({ length: 14 }, (_, col) => (
          <rect key={`${row}-${col}`} x={col * 30 - (row % 2) * 15} y={176 + row * 18} width="28" height="16" style={{ fill: "var(--bd-paper)", opacity: (row + col) % 2 ? 0.2 : 0.07 }} />
        )),
      )}
      <rect width="400" height="12" style={{ fill: "var(--bd-paper)", opacity: 0.6 }} />
      <CeilingTube x={76} y={12} w={50} />
      <CeilingTube x={300} y={12} w={50} />

      {/* shelves on the left with bottles, cans and snacks */}
      <rect x="10" y="40" width="130" height="132" rx="3" style={fill("bd-wood")} />
      <rect x="14" y="44" width="122" height="124" style={{ fill: "var(--bd-wall)", opacity: 0.45 }} />
      <ShelfRow x={20} y={80} kinds="bbbcbbbcbb" />
      <ShelfRow x={20} y={118} kinds="ccsscsscss" />
      <ShelfRow x={20} y={156} kinds="bsbcbsbcbs" />
      <rect x="16" y="82" width="12" height="4" rx="1" style={{ fill: "var(--bd-accent-3)" }} />
      <rect x="16" y="120" width="12" height="4" rx="1" style={{ fill: "var(--bd-accent-3)" }} />

      {/* the shop window, a lit sign above it and an open sign in the corner */}
      <rect x="158" y="14" width="88" height="24" rx="5" style={fill("bd-wood-2")} />
      <rect x="163" y="18" width="78" height="16" rx="3" style={LAMP_LIT} />
      <Glow cx={202} cy={26} r={52} strength={0.45} />
      <SignText x={202} y={30.5} size={12} fillColour="var(--bd-wood-2)">SPÄTI</SignText>
      <SceneWindow x={170} y={54} w={64} h={60} sill={false} />
      <rect x="174" y="58" width="32" height="12" rx="3" style={{ fill: "var(--bd-accent-1)" }} />
      <SignText x={190} y={67} size={7}>Geöffnet</SignText>

      {/* Pfand crates stacked by the window and a newspaper stand */}
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={150 + (i % 2) * 4} y={158 - i * 14} width="36" height="14" rx="2" style={fill("bd-accent-2")} />
          {[0, 1, 2, 3].map((b) => (
            <rect key={b} x={154 + (i % 2) * 4 + b * 8} y={150 - i * 14} width="5" height="10" rx="2" style={fill("bd-plant")} />
          ))}
        </g>
      ))}
      <rect x="246" y="116" width="26" height="56" rx="2" style={fill("bd-wood-2")} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x="249" y={120 + i * 16} width="20" height="12" style={{ fill: "var(--bd-paper)", opacity: 0.92 }} />
      ))}
      <rect x="251" y="123" width="10" height="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.6 }} />
      <Shadow cx={170} cy={173} rx={26} />

      {/* the drinks fridge with a lit top */}
      <rect x="282" y="46" width="50" height="126" rx="4" style={fill("bd-metal")} />
      <rect x="288" y="54" width="38" height="108" rx="2" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      {[62, 88, 114, 140].map((y, r) => (
        <g key={y}>
          <rect x="288" y={y + 14} width="38" height="2" style={fill("bd-metal")} />
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={291 + i * 8.5} y={y - 8} width="6" height="22" rx="2.5" style={fill(ACCENTS[(i + r) % 4])} />
          ))}
        </g>
      ))}
      <rect x="282" y="40" width="50" height="8" rx="2" style={LAMP_LIT} />
      <rect x="326" y="80" width="3" height="40" rx="1.5" style={fill("bd-paper")} />

      {/* the counter: a till, sweets, a lighter stand and a chip clip rack */}
      <rect x="340" y="132" width="60" height="40" rx="3" style={fill("bd-wood")} />
      <rect x="340" y="128" width="60" height="6" rx="2" style={fill("bd-wood-2")} />
      <rect x="350" y="106" width="34" height="22" rx="3" style={fill("bd-metal")} />
      <rect x="355" y="111" width="22" height="9" rx="1.5" style={{ fill: "var(--bd-lamp-colour)", opacity: 0.85 }} />
      <rect x="388" y="108" width="10" height="20" rx="2" style={fill("bd-accent-3")} />
      {[0, 1].map((i) => (
        <g key={i}>
          <circle cx={346 + i * 10} cy="122" r="4.5" style={{ fill: ["var(--bd-accent-1)", "var(--bd-plant)"][i], opacity: 0.9 }} />
        </g>
      ))}
      <rect x="342" y="94" width="16" height="10" rx="2" style={fill("bd-accent-1")} />
      <Shadow cx={370} cy={173} rx={32} />
    </g>
  );
}
