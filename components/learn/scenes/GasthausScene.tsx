import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });
const LAMP_LIT = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" };

/** The Gasthaus: panelled wall, a window with checked curtains, pendant lamps, and a table laid with a checked cloth, plates and glasses. */
export function GasthausScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* wooden panelling on the lower wall with a rail on top, boards on the floor, a beam across the top */}
      <rect y="110" width="400" height="62" style={fill("bd-wood")} />
      <rect y="106" width="400" height="6" style={fill("bd-wood-2")} />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={i * 50 + 6} y="118" width="38" height="46" rx="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.45 }} />
      ))}
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <rect y="30" width="400" height="8" style={fill("bd-wood-2")} />

      {/* window with checked curtains */}
      <SceneWindow x={160} y={50} w={80} h={48} />
      <path d="M150 48 L172 48 L168 100 L150 100 Z" style={fill("bd-accent-1")} />
      <path d="M250 48 L228 48 L232 100 L250 100 Z" style={fill("bd-accent-1")} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="152" y={54 + i * 14} width="16" height="6" style={{ fill: "var(--bd-paper)", opacity: 0.5 }} />
          <rect x="232" y={54 + i * 14} width="16" height="6" style={{ fill: "var(--bd-paper)", opacity: 0.5 }} />
        </g>
      ))}

      {/* pendant lamps and framed pictures */}
      {[70, 330].map((x) => (
        <g key={x}>
          <rect x={x - 1} y="38" width="2" height="22" style={fill("bd-metal")} />
          <path d={`M${x - 14} 74 L${x + 14} 74 L${x + 8} 60 L${x - 8} 60 Z`} style={fill("bd-accent-3")} />
          <circle cx={x} cy="76" r="6" style={LAMP_LIT} />
          <circle cx={x} cy="80" r="40" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.28)" }} />
        </g>
      ))}
      <rect x="28" y="56" width="30" height="38" rx="2" style={fill("bd-wood-2")} />
      <rect x="33" y="61" width="20" height="28" style={fill("bd-paper")} />
      <rect x="344" y="56" width="30" height="38" rx="2" style={fill("bd-wood-2")} />
      <rect x="349" y="61" width="20" height="28" style={fill("bd-paper")} />

      {/* the table, laid with a checked cloth */}
      <rect x="92" y="150" width="216" height="12" rx="3" style={fill("bd-accent-1")} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={98 + i * 24} y="150" width="12" height="12" style={{ fill: "var(--bd-paper)", opacity: 0.7 }} />
      ))}
      <rect x="104" y="162" width="6" height="42" style={fill("bd-wood-2")} />
      <rect x="290" y="162" width="6" height="42" style={fill("bd-wood-2")} />
      {/* plates and glasses */}
      <ellipse cx="140" cy="148" rx="16" ry="4" style={{ fill: "var(--bd-paper)" }} />
      <ellipse cx="260" cy="148" rx="16" ry="4" style={{ fill: "var(--bd-paper)" }} />
      <rect x="190" y="132" width="10" height="18" rx="2" style={{ fill: "var(--bd-accent-3)", opacity: 0.9 }} />
      <rect x="208" y="136" width="9" height="14" rx="2" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
    </g>
  );
}
