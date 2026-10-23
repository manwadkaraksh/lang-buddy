import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });

/** Maya's bedroom: a window with curtains, a bed with a duvet and pillow, a bedside table with a lamp, a plant and a rug. */
export function BedroomScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <ellipse cx="200" cy="204" rx="120" ry="14" style={{ fill: "var(--bd-accent-2)", opacity: 0.35 }} />

      {/* window with curtains */}
      <SceneWindow x={236} y={44} w={76} h={62} />
      <path d="M222 40 L246 40 L242 112 L222 112 Z" style={fill("bd-accent-1")} />
      <path d="M326 40 L302 40 L306 112 L326 112 Z" style={fill("bd-accent-1")} />

      {/* the bed */}
      <rect x="24" y="92" width="14" height="86" rx="3" style={fill("bd-wood-2")} />
      <rect x="30" y="132" width="168" height="40" rx="5" style={fill("bd-wood")} />
      <rect x="38" y="116" width="156" height="34" rx="8" style={fill("bd-accent-2")} />
      <rect x="42" y="106" width="46" height="22" rx="9" style={{ fill: "var(--bd-paper)" }} />
      <rect x="38" y="140" width="156" height="12" rx="5" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
      <rect x="186" y="150" width="8" height="26" style={fill("bd-wood-2")} />
      <rect x="32" y="170" width="8" height="8" style={fill("bd-wood-2")} />

      {/* bedside table and lamp */}
      <rect x="204" y="136" width="38" height="36" rx="3" style={fill("bd-wood")} />
      <rect x="204" y="132" width="38" height="6" rx="2" style={fill("bd-wood-2")} />
      <rect x="221" y="120" width="4" height="14" style={fill("bd-metal")} />
      <path d="M209 106 L237 106 L231 122 L215 122 Z" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" }} />
      <circle cx="223" cy="116" r="34" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.28)" }} />

      {/* a plant in the corner and a framed picture */}
      <rect x="356" y="138" width="22" height="34" rx="3" style={fill("bd-accent-1")} />
      <circle cx="367" cy="126" r="14" style={fill("bd-plant")} />
      <circle cx="356" cy="136" r="9" style={fill("bd-plant")} />
      <circle cx="378" cy="134" r="9" style={fill("bd-plant")} />
      <rect x="100" y="52" width="40" height="30" rx="2" style={fill("bd-wood-2")} />
      <rect x="105" y="57" width="30" height="20" style={fill("bd-paper")} />
    </g>
  );
}
