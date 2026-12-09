import { SceneWindow } from "./SceneWindow";
import { Boards, fill, Frame, Glow, LAMP_LIT, Plant, Shadow, Skirting } from "./scene-parts";

/** A living room: a sofa with cushions, a rug and a low table with cups, a bookshelf, a floor lamp, a window, pictures and a plant. */
export function LivingRoomScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <Boards />
      <Skirting />

      <SceneWindow x={150} y={40} w={90} h={86} />
      <Frame x={40} y={52} w={44} h={34} />
      <Frame x={92} y={60} w={28} h={24} tone="bd-accent-1" />

      {/* the bookshelf */}
      <rect x="286" y="54" width="86" height="118" rx="2" style={fill("bd-wood-2")} />
      {[0, 1, 2, 3].map((row) => (
        <g key={row}>
          <rect x="290" y={58 + row * 28} width="78" height="24" style={{ fill: "#000", opacity: 0.12 }} />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <rect key={i} x={293 + i * 9 + (row % 2) * 6} y={62 + row * 28 + (i % 3)} width="7" height={20 - (i % 3)} rx="1" style={fill(["bd-accent-1", "bd-accent-2", "bd-accent-3", "bd-paper"][(i + row) % 4])} />
          ))}
        </g>
      ))}

      {/* the floor lamp */}
      <Glow cx={262} cy={92} r={60} strength={0.6} />
      <rect x="261" y="96" width="2.4" height="76" style={fill("bd-metal")} />
      <ellipse cx="262" cy="172" rx="10" ry="2.4" style={fill("bd-metal")} />
      <path d="M248 96 L276 96 L270 76 L254 76 Z" style={fill("bd-paper")} />
      <ellipse cx="262" cy="97" rx="9" ry="2.4" style={LAMP_LIT} />

      {/* the rug and the sofa */}
      <ellipse cx="160" cy="200" rx="120" ry="18" style={{ fill: "var(--bd-accent-2)", opacity: 0.45 }} />
      <Shadow cx={120} cy={176} rx={84} />
      <rect x="36" y="112" width="168" height="40" rx="10" style={fill("bd-accent-1")} />
      <rect x="30" y="134" width="180" height="34" rx="8" style={fill("bd-accent-1")} />
      <rect x="30" y="134" width="180" height="34" rx="8" style={{ fill: "#000", opacity: 0.08 }} />
      <rect x="26" y="124" width="16" height="44" rx="6" style={fill("bd-accent-1")} />
      <rect x="198" y="124" width="16" height="44" rx="6" style={fill("bd-accent-1")} />
      <rect x="48" y="118" width="26" height="22" rx="6" transform="rotate(-8 61 129)" style={fill("bd-accent-3")} />
      <rect x="168" y="118" width="26" height="22" rx="6" transform="rotate(8 181 129)" style={fill("bd-accent-2")} />
      <path d="M40 168 L40 174 M200 168 L200 174" strokeWidth="3" style={{ stroke: "var(--bd-wood-2)" }} />

      {/* the low table with two cups */}
      <Shadow cx={160} cy={204} rx={44} />
      <rect x="116" y="186" width="88" height="6" rx="2" style={fill("bd-wood")} />
      <path d="M122 192 L122 204 M198 192 L198 204" strokeWidth="3" style={{ stroke: "var(--bd-wood-2)" }} />
      <rect x="140" y="178" width="8" height="8" rx="2" style={fill("bd-paper")} />
      <rect x="164" y="178" width="8" height="8" rx="2" style={fill("bd-accent-3")} />

      <Plant x={382} base={196} h={40} pot="bd-accent-2" />
    </g>
  );
}
