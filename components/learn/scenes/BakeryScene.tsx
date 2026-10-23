import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });
const ACCENTS = ["bd-accent-1", "bd-accent-3", "bd-wood-2"];

/** The bakery: loaves on the back shelves, a window, a glass display of pastries and the counter. */
export function BakeryScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />

      {/* shelves of bread on the left */}
      <rect x="14" y="40" width="130" height="132" rx="3" style={fill("bd-wood")} />
      {[78, 118, 158].map((y, row) => (
        <g key={y}>
          {Array.from({ length: 4 }, (_, i) => (
            <ellipse key={i} cx={36 + i * 30} cy={y - 10} rx="13" ry={row === 1 ? 7 : 10} style={fill(ACCENTS[(i + row) % 3])} />
          ))}
          <rect x="20" y={y} width="118" height="4" rx="1.5" style={fill("bd-wood-2")} />
        </g>
      ))}

      {/* window and a hanging lamp */}
      <SceneWindow x={176} y={40} w={68} h={54} />
      <rect x="276" y="14" width="3" height="20" style={fill("bd-metal")} />
      <circle cx="277" cy="40" r="10" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" }} />
      <circle cx="277" cy="40" r="34" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.3)" }} />

      {/* counter with the glass display */}
      <rect x="168" y="138" width="232" height="34" rx="3" style={fill("bd-wood")} />
      <rect x="168" y="134" width="232" height="6" rx="2" style={fill("bd-wood-2")} />
      <rect x="182" y="102" width="150" height="32" rx="4" style={{ fill: "#dfe9ef", opacity: 0.8 }} />
      {Array.from({ length: 6 }, (_, i) => (
        <ellipse key={i} cx={198 + i * 24} cy={124} rx="9" ry="6" style={fill(ACCENTS[i % 3])} />
      ))}
      <rect x="346" y="116" width="34" height="18" rx="3" style={fill("bd-metal")} />
      <rect x="351" y="120" width="22" height="7" rx="1.5" style={{ fill: "#dfe9ef" }} />
    </g>
  );
}
