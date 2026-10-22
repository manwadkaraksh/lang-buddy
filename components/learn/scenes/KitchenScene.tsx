import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });

/** The flat kitchen: window, a shelf with a steaming mug, cabinets and a counter, a pendant lamp. */
export function KitchenScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <SceneWindow x={158} y={30} w={84} h={80} />

      {/* shelf and mug */}
      <rect x="136" y="132" width="128" height="8" rx="2" style={fill("bd-wood-2")} />
      <rect x="192" y="110" width="16" height="22" rx="4" style={{ fill: "#ffffff" }} />
      <path d="M208 116 q7 2 0 10" style={{ fill: "none", stroke: "#ffffff", strokeWidth: 3 }} />
      <path d="M196 102 q-4 -5 0 -9 M204 102 q-4 -5 0 -9" style={{ fill: "none", stroke: "var(--bd-metal)", strokeWidth: 1.6, strokeLinecap: "round" }} />

      {/* cabinets and counter on the right */}
      <rect x="296" y="36" width="84" height="62" rx="4" style={fill("bd-wood")} />
      <rect x="337" y="36" width="2" height="62" style={fill("bd-wood-2")} />
      <rect x="328" y="62" width="4" height="12" rx="2" style={fill("bd-metal")} />
      <rect x="344" y="62" width="4" height="12" rx="2" style={fill("bd-metal")} />
      <rect x="282" y="150" width="118" height="26" rx="3" style={fill("bd-wood")} />
      <rect x="282" y="146" width="118" height="6" rx="2" style={fill("bd-wood-2")} />

      {/* pendant lamp with its glow (visible in the evening and at night) */}
      <path d="M62 0 L62 36" style={{ stroke: "var(--bd-metal)", strokeWidth: 2, fill: "none" }} />
      <circle cx="62" cy="62" r="46" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.5)" }} />
      <path d="M46 52 Q62 28 78 52 Z" style={fill("bd-metal")} />
      <circle cx="62" cy="54" r="5" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(0.4 + var(--bd-lamp-o) * 0.6)" }} />
    </g>
  );
}
