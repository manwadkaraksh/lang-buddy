// Copied from components/learn (the app). Re-copy if the backdrop changes.
import { SceneWindow } from "./SceneWindow";
import { Boards, fill, Glow, PendantLamp, Plant, Shadow, SignText, Skirting, WallClock } from "./scene-parts";

/** A flat kitchen: a window with herbs on the sill, a fridge with a note, a shelf with jars, cabinets, a counter with a sink, kettle and fruit, hanging utensils, a wall clock and a pendant lamp. */
export function KitchenScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <Boards />
      <Skirting />

      {/* the window, with herbs on the sill */}
      <SceneWindow x={158} y={32} w={84} h={72} />
      {[170, 196, 222].map((x, i) => (
        <g key={x}>
          <rect x={x} y="102" width="14" height="10" rx="2" style={fill("bd-accent-1")} />
          <path d={`M${x + 7} 102 Q${x + 1} 92 ${x + 4} 86 Q${x + 8} 94 ${x + 7} 102 Z M${x + 7} 102 Q${x + 13} 94 ${x + 11} 88 Q${x + 7} 96 ${x + 7} 102 Z`} style={{ ...fill("bd-plant"), opacity: i === 1 ? 0.85 : 1 }} />
        </g>
      ))}

      {/* a tall fridge with magnets and a shopping note */}
      <rect x="8" y="44" width="46" height="128" rx="4" style={fill("bd-paper")} />
      <rect x="8" y="44" width="46" height="128" rx="4" fill="none" strokeWidth="1.5" style={{ stroke: "var(--bd-metal)" }} />
      <rect x="8" y="86" width="46" height="2" style={fill("bd-metal")} />
      <rect x="46" y="58" width="3" height="20" rx="1.5" style={fill("bd-metal")} />
      <rect x="46" y="100" width="3" height="28" rx="1.5" style={fill("bd-metal")} />
      <rect x="16" y="96" width="30" height="24" style={{ fill: "var(--bd-accent-3)", opacity: 0.85 }} />
      <SignText x={31} y={105} size={6.5} fillColour="var(--bd-wood-2)">Einkauf</SignText>
      <rect x="20" y="109" width="22" height="1.4" style={{ fill: "var(--bd-wood-2)", opacity: 0.6 }} />
      <rect x="20" y="113" width="18" height="1.4" style={{ fill: "var(--bd-wood-2)", opacity: 0.6 }} />
      <circle cx="18" cy="130" r="3.5" style={fill("bd-accent-1")} />
      <circle cx="40" cy="136" r="3.5" style={fill("bd-plant")} />
      <circle cx="26" cy="144" r="3.5" style={fill("bd-accent-2")} />
      <Shadow cx={31} cy={173} rx={28} />

      {/* a shelf with jars, a mug and a plant */}
      <rect x="116" y="132" width="26" height="4" rx="1" style={fill("bd-wood-2")} />
      <rect x="78" y="124" width="170" height="8" rx="2" style={fill("bd-wood-2")} />
      <rect x="82" y="132" width="4" height="8" style={fill("bd-metal")} />
      <rect x="240" y="132" width="4" height="8" style={fill("bd-metal")} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={86 + i * 17} y="104" width="14" height="20" rx="3" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
          <rect x={86 + i * 17} y="104" width="14" height="6" rx="2" style={fill(["bd-accent-1", "bd-accent-3", "bd-plant"][i])} />
          <rect x={88 + i * 17} y="112" width="10" height="7" style={{ fill: ["var(--bd-accent-3)", "var(--bd-wood)", "var(--bd-accent-2)"][i], opacity: 0.7 }} />
        </g>
      ))}
      <rect x="196" y="106" width="16" height="18" rx="4" style={{ fill: "#ffffff" }} />
      <path d="M212 111 q7 2 0 9" style={{ fill: "none", stroke: "#ffffff", strokeWidth: 3 }} />
      <path d="M200 98 q-4 -5 0 -9 M208 98 q-4 -5 0 -9" style={{ fill: "none", stroke: "var(--bd-metal)", strokeWidth: 1.6, strokeLinecap: "round" }} />
      <Plant x={228} base={124} h={16} pot="bd-accent-2" />

      {/* wall cabinets, a rail with utensils and a clock */}
      <rect x="276" y="30" width="112" height="62" rx="4" style={fill("bd-wood")} />
      <rect x="331" y="30" width="2" height="62" style={fill("bd-wood-2")} />
      <rect x="322" y="56" width="4" height="12" rx="2" style={fill("bd-metal")} />
      <rect x="338" y="56" width="4" height="12" rx="2" style={fill("bd-metal")} />
      <rect x="282" y="36" width="42" height="50" rx="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.35 }} />
      <rect x="340" y="36" width="42" height="50" rx="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.35 }} />
      <rect x="282" y="104" width="100" height="2.5" rx="1" style={fill("bd-metal")} />
      {[[290, "bd-accent-1"], [306, "bd-metal"], [322, "bd-accent-3"], [338, "bd-metal"], [354, "bd-accent-2"]].map(([x, c]) => (
        <g key={x as number}>
          <rect x={(x as number) + 3} y="105" width="2" height="20" style={fill("bd-metal")} />
          <ellipse cx={(x as number) + 4} cy="130" rx="5" ry="6" style={fill(c as string)} />
        </g>
      ))}
      <WallClock cx={262} cy={62} r={11} hour={[-3, -4]} minute={[5, 2]} />

      {/* the counter: a sink with a tap, a kettle, a cutting board and a fruit bowl */}
      <rect x="262" y="148" width="138" height="28" rx="3" style={fill("bd-wood")} />
      <rect x="262" y="144" width="138" height="6" rx="2" style={fill("bd-wood-2")} />
      <rect x="300" y="146" width="40" height="3" rx="1.5" style={{ fill: "var(--bd-metal)", opacity: 0.8 }} />
      <path d="M322 146 L322 130 Q322 124 328 124" style={{ fill: "none", stroke: "var(--bd-metal)", strokeWidth: 3, strokeLinecap: "round" }} />
      <rect x="268" y="128" width="24" height="18" rx="5" style={fill("bd-accent-2")} />
      <path d="M292 134 q8 -3 6 -9" style={{ fill: "none", stroke: "var(--bd-accent-2)", strokeWidth: 3, strokeLinecap: "round" }} />
      <rect x="276" y="122" width="8" height="6" rx="3" style={fill("bd-metal")} />
      <rect x="344" y="141" width="30" height="5" rx="1.5" style={fill("bd-wood-2")} />
      <path d="M380 144 Q388 128 396 144 Z" style={fill("bd-paper")} />
      {[[384, 138, "bd-accent-1"], [390, 140, "bd-accent-3"], [387, 134, "bd-plant"]].map(([x, y, c]) => (
        <circle key={x as number} cx={x as number} cy={y as number} r="4" style={fill(c as string)} />
      ))}
      <Shadow cx={330} cy={177} rx={62} />

      {/* a rug and a stool in the foreground */}
      <ellipse cx="170" cy="206" rx="64" ry="9" style={{ fill: "var(--bd-accent-2)", opacity: 0.32 }} />
      <rect x="336" y="190" width="30" height="5" rx="2" style={fill("bd-wood")} />
      <rect x="340" y="195" width="3" height="22" style={fill("bd-wood-2")} />
      <rect x="360" y="195" width="3" height="22" style={fill("bd-wood-2")} />

      {/* a pendant lamp */}
      <PendantLamp x={62} drop={34} />
      <Glow cx={62} cy={92} r={56} strength={0.35} />
    </g>
  );
}
