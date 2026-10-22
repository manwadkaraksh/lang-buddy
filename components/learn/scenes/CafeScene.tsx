import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });

function Table({ x }: { x: number }) {
  return (
    <g>
      <ellipse cx={x} cy="150" rx="34" ry="8" style={fill("bd-wood")} />
      <rect x={x - 3} y="150" width="6" height="22" style={fill("bd-wood-2")} />
      <ellipse cx={x} cy="173" rx="14" ry="3" style={fill("bd-wood-2")} />
      {/* two cups */}
      <rect x={x - 18} y="138" width="11" height="11" rx="3" style={{ fill: "#ffffff" }} />
      <rect x={x + 8} y="138" width="11" height="11" rx="3" style={{ fill: "#ffffff" }} />
    </g>
  );
}

/** A café: a window, a chalkboard menu, a counter with a coffee machine, two small tables and pendant lamps. */
export function CafeScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />

      <SceneWindow x={26} y={40} w={76} h={74} />

      {/* chalkboard menu */}
      <rect x="132" y="38" width="62" height="72" rx="4" style={fill("bd-wood")} />
      <rect x="138" y="44" width="50" height="60" rx="2" style={{ fill: "#3a4a44" }} />
      <path d="M144 56 L180 56 M144 68 L174 68 M144 80 L182 80 M144 92 L170 92" style={{ stroke: "#e9efe9", strokeWidth: 2, strokeLinecap: "round", fill: "none", opacity: 0.8 }} />

      {/* counter and coffee machine */}
      <rect x="236" y="130" width="164" height="42" rx="3" style={fill("bd-wood")} />
      <rect x="236" y="126" width="164" height="7" rx="2" style={fill("bd-wood-2")} />
      <rect x="312" y="92" width="52" height="34" rx="4" style={fill("bd-metal")} />
      <rect x="320" y="100" width="14" height="12" rx="2" style={{ fill: "#dfe9ef" }} />
      <rect x="342" y="100" width="14" height="12" rx="2" style={{ fill: "var(--bd-accent-1)" }} />
      <rect x="246" y="112" width="26" height="14" rx="3" style={{ fill: "var(--bd-paper)" }} />

      <Table x={92} />
      <Table x={190} />

      {/* pendant lamps */}
      {[92, 190].map((x) => (
        <g key={x}>
          <path d={`M${x} 0 L${x} 78`} style={{ stroke: "var(--bd-metal)", strokeWidth: 2, fill: "none" }} />
          <circle cx={x} cy="96" r="40" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.4)" }} />
          <path d={`M${x - 14} 88 Q${x} 66 ${x + 14} 88 Z`} style={fill("bd-accent-3")} />
        </g>
      ))}
    </g>
  );
}
