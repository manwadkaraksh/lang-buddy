import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });

function Chair({ x }: { x: number }) {
  return (
    <g>
      <rect x={x} y="128" width="44" height="30" rx="5" style={fill("bd-accent-2")} />
      <rect x={x - 3} y="152" width="50" height="10" rx="4" style={fill("bd-accent-2")} />
      <rect x={x + 6} y="162" width="4" height="12" style={fill("bd-metal")} />
      <rect x={x + 34} y="162" width="4" height="12" style={fill("bd-metal")} />
    </g>
  );
}

/** A waiting room (Bürgeramt, doctor, pharmacy): a row of chairs, a reception hatch with a screen, a notice board and a plant. */
export function WaitingRoomScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />

      <SceneWindow x={30} y={36} w={70} h={64} />

      {/* the row of chairs and a plant */}
      <Chair x={30} />
      <Chair x={80} />
      <rect x="140" y="146" width="22" height="26" rx="4" style={fill("bd-wood-2")} />
      <path d="M151 146 Q136 126 142 110 Q154 124 151 146 Z M151 146 Q168 130 164 112 Q152 124 151 146 Z" style={fill("bd-plant")} />

      {/* notice board */}
      <rect x="176" y="42" width="56" height="42" rx="3" style={fill("bd-wood")} />
      <rect x="184" y="50" width="18" height="14" style={fill("bd-paper")} />
      <rect x="208" y="52" width="16" height="20" style={fill("bd-paper")} />
      <rect x="186" y="70" width="14" height="8" style={fill("bd-paper")} />

      {/* reception desk with a hatch and a number screen */}
      <rect x="252" y="64" width="124" height="70" rx="3" style={fill("bd-wall")} />
      <rect x="252" y="64" width="124" height="70" rx="3" style={{ fill: "none", stroke: "var(--bd-wood-2)", strokeWidth: 3 }} />
      <rect x="264" y="74" width="100" height="40" rx="2" style={{ fill: "#dfe9ef", opacity: 0.8 }} />
      <rect x="292" y="26" width="44" height="22" rx="3" style={fill("bd-metal")} />
      <rect x="298" y="31" width="32" height="12" rx="2" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" }} />
      <rect x="246" y="134" width="136" height="38" rx="3" style={fill("bd-wood")} />
      <rect x="246" y="130" width="136" height="7" rx="2" style={fill("bd-wood-2")} />
    </g>
  );
}
