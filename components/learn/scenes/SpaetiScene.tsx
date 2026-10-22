import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });
const ACCENTS = ["bd-accent-1", "bd-accent-2", "bd-accent-3"];

/** A row of bottles or packs on a shelf. */
function ShelfRow({ x, y, count }: { x: number; y: number; count: number }) {
  return (
    <g>
      {Array.from({ length: count }, (_, i) => (
        <rect key={i} x={x + i * 12} y={y - (i % 2 ? 16 : 20)} width="8" height={i % 2 ? 16 : 20} rx="2" style={fill(ACCENTS[i % 3])} />
      ))}
      <rect x={x - 3} y={y} width={count * 12 + 2} height="4" rx="1.5" style={fill("bd-wood-2")} />
    </g>
  );
}

/** The Späti: a corner shop with shelves of drinks and snacks, a glowing sign, a window and the counter. */
export function SpaetiScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />

      {/* shelves on the left */}
      <rect x="14" y="44" width="124" height="128" rx="3" style={fill("bd-wood")} />
      <ShelfRow x={24} y={80} count={9} />
      <ShelfRow x={24} y={116} count={9} />
      <ShelfRow x={24} y={152} count={9} />

      {/* shop window with the sign glowing above it */}
      <SceneWindow x={170} y={50} w={64} h={64} />
      <rect x="160" y="14" width="84" height="22" rx="5" style={fill("bd-wood-2")} />
      <rect x="166" y="19" width="72" height="12" rx="3" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(0.55 + var(--bd-lamp-o) * 0.45)" }} />
      <circle cx="202" cy="25" r="44" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.35)" }} />

      {/* drinks fridge */}
      <rect x="258" y="52" width="48" height="120" rx="4" style={fill("bd-metal")} />
      <rect x="264" y="60" width="36" height="104" rx="2" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      {[72, 98, 124, 150].map((y) => (
        <rect key={y} x="268" y={y} width="28" height="8" rx="2" style={fill(ACCENTS[(y / 26) % 3 | 0])} />
      ))}

      {/* counter with the till */}
      <rect x="318" y="132" width="82" height="40" rx="3" style={fill("bd-wood")} />
      <rect x="318" y="128" width="82" height="6" rx="2" style={fill("bd-wood-2")} />
      <rect x="340" y="108" width="34" height="20" rx="3" style={fill("bd-metal")} />
      <rect x="346" y="113" width="22" height="8" rx="1.5" style={{ fill: "#dfe9ef" }} />
    </g>
  );
}
