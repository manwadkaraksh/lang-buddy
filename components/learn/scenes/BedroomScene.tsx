import { SceneWindow } from "./SceneWindow";
import { Boards, fill, Frame, Glow, LAMP_LIT, Plant, Shadow, Skirting } from "./scene-parts";

/** Maya's bedroom: a window with curtains, a bed with a duvet and pillows, a shelf of books above it, a bedside table with a lit lamp and an alarm clock, a wardrobe, a laundry basket, slippers on a rug, a poster and a plant. */
export function BedroomScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <Boards />
      <Skirting />
      <ellipse cx="170" cy="206" rx="130" ry="14" style={{ fill: "var(--bd-accent-2)", opacity: 0.35 }} />
      <ellipse cx="170" cy="206" rx="104" ry="9" style={{ fill: "var(--bd-paper)", opacity: 0.18 }} />

      {/* window with curtains */}
      <SceneWindow x={250} y={44} w={64} h={62} />
      <path d="M232 38 L262 38 L256 116 L232 116 Z" style={fill("bd-accent-1")} />
      <path d="M332 38 L302 38 L308 116 L332 116 Z" style={fill("bd-accent-1")} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={236 + i * 8} y="40" width="1.5" height="74" style={{ fill: "#000", opacity: 0.1 }} />
          <rect x={312 + i * 6} y="40" width="1.5" height="74" style={{ fill: "#000", opacity: 0.1 }} />
        </g>
      ))}
      <rect x="228" y="34" width="108" height="4" rx="2" style={fill("bd-wood-2")} />

      {/* a shelf of books, a plant and a frame above the bed */}
      <rect x="44" y="64" width="112" height="5" rx="2" style={fill("bd-wood-2")} />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={48 + i * 7} y={i % 2 ? 46 : 42} width="6" height={i % 2 ? 18 : 22} rx="1" style={fill(["bd-accent-1", "bd-accent-2", "bd-accent-3", "bd-plant", "bd-wood", "bd-accent-1"][i])} />
      ))}
      <Plant x={116} base={64} h={14} pot="bd-accent-3" />
      <Frame x={134} y={38} w={20} h={24} tone="bd-accent-2" />
      <Frame x={168} y={56} w={30} h={38} tone="bd-plant" />

      {/* the bed: a headboard, pillows, a duvet, sheets and a throw */}
      <rect x="22" y="88" width="16" height="90" rx="3" style={fill("bd-wood-2")} />
      <rect x="30" y="132" width="170" height="42" rx="5" style={fill("bd-wood")} />
      <rect x="38" y="114" width="158" height="38" rx="9" style={fill("bd-accent-2")} />
      <rect x="40" y="104" width="44" height="22" rx="9" style={{ fill: "var(--bd-paper)" }} />
      <rect x="88" y="106" width="36" height="20" rx="8" style={{ fill: "var(--bd-paper)", opacity: 0.85 }} />
      <rect x="38" y="140" width="158" height="12" rx="5" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
      <path d="M130 114 Q150 112 196 118 L196 146 Q160 142 130 146 Z" style={{ fill: "var(--bd-accent-1)", opacity: 0.55 }} />
      <rect x="186" y="150" width="10" height="26" style={fill("bd-wood-2")} />
      <rect x="32" y="172" width="8" height="8" style={fill("bd-wood-2")} />
      <Shadow cx={112} cy={180} rx={92} ry={4} />

      {/* the bedside table, a lamp that glows at night, and an alarm clock */}
      <rect x="204" y="136" width="38" height="38" rx="3" style={fill("bd-wood")} />
      <rect x="204" y="132" width="38" height="6" rx="2" style={fill("bd-wood-2")} />
      <rect x="208" y="146" width="30" height="10" rx="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.4 }} />
      <circle cx="223" cy="151" r="1.6" style={fill("bd-metal")} />
      <rect x="221" y="120" width="4" height="14" style={fill("bd-metal")} />
      <path d="M209 106 L237 106 L231 122 L215 122 Z" style={LAMP_LIT} />
      <Glow cx={223} cy={116} r={42} strength={0.55} />
      <circle cx="210" cy="127" r="5.5" style={fill("bd-paper")} />
      <circle cx="210" cy="127" r="5.5" fill="none" strokeWidth="1.4" style={{ stroke: "var(--bd-accent-1)" }} />
      <path d="M210 127 L210 123 M210 127 L213 128" strokeWidth="1" strokeLinecap="round" style={{ stroke: "var(--bd-wood-2)" }} />
      <Shadow cx={223} cy={175} rx={22} />

      {/* a laundry basket, a wardrobe, a plant and slippers */}
      <rect x="258" y="142" width="30" height="30" rx="5" style={fill("bd-wood")} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={260 + i * 9} y="146" width="2" height="24" style={{ fill: "var(--bd-wood-2)", opacity: 0.6 }} />
      ))}
      <rect x="262" y="134" width="22" height="10" rx="4" style={fill("bd-accent-3")} />
      <rect x="268" y="130" width="12" height="8" rx="3" style={fill("bd-paper")} />
      <rect x="334" y="52" width="62" height="122" rx="3" style={fill("bd-wood")} />
      <rect x="364" y="52" width="2" height="122" style={fill("bd-wood-2")} />
      <rect x="340" y="60" width="20" height="48" rx="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.35 }} />
      <rect x="370" y="60" width="20" height="48" rx="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.35 }} />
      <rect x="340" y="116" width="20" height="50" rx="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.35 }} />
      <rect x="370" y="116" width="20" height="50" rx="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.35 }} />
      <rect x="359" y="100" width="3" height="12" rx="1.5" style={fill("bd-metal")} />
      <rect x="368" y="100" width="3" height="12" rx="1.5" style={fill("bd-metal")} />
      <Shadow cx={365} cy={175} rx={34} />
      <path d="M142 204 Q136 196 146 198 L154 202 Z M158 206 Q152 198 162 200 L170 204 Z" style={fill("bd-accent-1")} />
    </g>
  );
}
