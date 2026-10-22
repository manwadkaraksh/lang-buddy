import { SceneWindow } from "./SceneWindow";

const fill = (token: string) => ({ fill: `var(--${token})` });

/** The stairwell: a flat door on the left, steps and a handrail on the right, a high window, a plant. */
export function StairwellScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />

      {/* the flat door with its number plate */}
      <rect x="34" y="50" width="70" height="124" rx="4" style={fill("bd-wood")} />
      <rect x="44" y="62" width="50" height="46" rx="2" style={fill("bd-wood-2")} />
      <rect x="44" y="116" width="50" height="46" rx="2" style={fill("bd-wood-2")} />
      <circle cx="94" cy="118" r="3" style={fill("bd-metal")} />
      <rect x="58" y="36" width="22" height="10" rx="2" style={fill("bd-paper")} />

      <SceneWindow x={160} y={34} w={46} h={56} />

      {/* steps rising to the right, with a handrail */}
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={232 + i * 34} y={172 - (i + 1) * 22} width={400 - (232 + i * 34)} height={(i + 1) * 22} style={fill(i % 2 ? "bd-wood" : "bd-wood-2")} />
      ))}
      <path d="M226 138 L400 28" style={{ stroke: "var(--bd-metal)", strokeWidth: 3, fill: "none" }} />
      {[0, 1, 2, 3, 4].map((i) => {
        const x = 250 + i * 34;
        const railY = 138 - ((x - 226) * 110) / 174; // the rail rises from (226, 138) to (400, 28)
        const stepTop = 172 - (i + 1) * 22; // the step this post stands on
        return <path key={i} d={`M${x} ${railY} L${x} ${stepTop}`} style={{ stroke: "var(--bd-metal)", strokeWidth: 1.6, fill: "none" }} />;
      })}

      {/* plant */}
      <rect x="132" y="150" width="26" height="24" rx="4" style={fill("bd-wood-2")} />
      <path d="M145 150 Q128 128 134 112 Q146 126 145 150 Z M145 150 Q162 132 158 114 Q146 126 145 150 Z" style={fill("bd-plant")} />

      {/* hanging lamp */}
      <path d="M118 0 L118 22" style={{ stroke: "var(--bd-metal)", strokeWidth: 2, fill: "none" }} />
      <circle cx="118" cy="40" r="40" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.45)" }} />
      <circle cx="118" cy="30" r="8" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(0.45 + var(--bd-lamp-o) * 0.55)" }} />
    </g>
  );
}
