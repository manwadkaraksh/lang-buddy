import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });

/** The office: a wide window, a desk with a monitor, a wall clock and a plant. */
export function OfficeScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <SceneWindow x={96} y={26} w={150} h={84} />

      {/* wall clock */}
      <circle cx="308" cy="52" r="20" style={fill("bd-paper")} />
      <circle cx="308" cy="52" r="20" style={{ fill: "none", stroke: "var(--bd-metal)", strokeWidth: 3 }} />
      <path d="M308 52 L308 40 M308 52 L317 56" style={{ stroke: "var(--bd-wood-2)", strokeWidth: 2, strokeLinecap: "round", fill: "none" }} />

      {/* desk, monitor and keyboard */}
      <rect x="96" y="152" width="212" height="9" rx="2" style={fill("bd-wood")} />
      <rect x="106" y="161" width="6" height="12" style={fill("bd-wood-2")} />
      <rect x="292" y="161" width="6" height="12" style={fill("bd-wood-2")} />
      <rect x="150" y="104" width="80" height="48" rx="3" style={fill("bd-metal")} />
      <rect x="155" y="109" width="70" height="36" rx="1.5" style={{ fill: "#dfe9ef" }} />
      <path d="M170 124 L180 124 M170 132 L204 132" style={{ stroke: "var(--bd-metal)", strokeWidth: 2, strokeLinecap: "round", fill: "none" }} />
      <rect x="186" y="147" width="8" height="5" style={fill("bd-metal")} />
      <rect x="156" y="148" width="26" height="4" rx="1.5" style={fill("bd-paper")} />

      {/* plant */}
      <rect x="340" y="140" width="28" height="32" rx="4" style={fill("bd-wood-2")} />
      <path d="M354 140 Q334 118 342 96 Q356 112 354 140 Z M354 140 Q376 122 370 98 Q356 114 354 140 Z M354 140 Q352 112 354 90 Q362 114 354 140 Z" style={fill("bd-plant")} />

      {/* ceiling light */}
      <circle cx="60" cy="14" r="46" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.4)" }} />
      <rect x="44" y="0" width="32" height="8" rx="3" style={fill("bd-metal")} />
    </g>
  );
}
