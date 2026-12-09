import { SceneWindow } from "./SceneWindow";
import { CeilingTube, fill, Shadow, SignText, Skirting, WallClock } from "./scene-parts";

/** A plain classroom chair: a backrest and seat on four thin legs. */
function Chair({ x, base = 178, tone = "bd-accent-2" }: { x: number; base?: number; tone?: string }) {
  return (
    <g>
      <Shadow cx={x} cy={base + 2} rx={12} ry={2.4} />
      <rect x={x - 10} y={base - 40} width="20" height="16" rx="3" style={fill(tone)} />
      <rect x={x - 11} y={base - 22} width="22" height="5" rx="2" style={fill(tone)} />
      <path d={`M${x - 9} ${base - 17} L${x - 10} ${base} M${x + 9} ${base - 17} L${x + 10} ${base} M${x - 9} ${base - 24} L${x - 9} ${base - 22} M${x + 9} ${base - 24} L${x + 9} ${base - 22}`} strokeWidth="2" strokeLinecap="round" fill="none" style={{ stroke: "var(--bd-metal)" }} />
    </g>
  );
}

/** A long white table on metal legs. */
function Table({ x, w, top = 146, base = 176 }: { x: number; w: number; top?: number; base?: number }) {
  return (
    <g>
      <Shadow cx={x + w / 2} cy={base + 2} rx={w / 2} />
      <rect x={x} y={top} width={w} height="5" rx="2" style={fill("bd-paper")} />
      <rect x={x} y={top + 4} width={w} height="2" style={{ fill: "#000", opacity: 0.1 }} />
      <path d={`M${x + 5} ${top + 5} L${x + 5} ${base} M${x + w - 5} ${top + 5} L${x + w - 5} ${base}`} strokeWidth="2.4" fill="none" style={{ stroke: "var(--bd-metal)" }} />
    </g>
  );
}

/** Room 2.14 at the Volkshochschule (the adult education centre): a whiteboard with the day's grammar, tables and chairs, a clock, a window, a door with the room number and a noticeboard. */
export function ClassroomScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={i * 48} y="172" width="1.2" height="68" style={{ fill: "#000", opacity: 0.06 }} />
      ))}
      <Skirting />
      <CeilingTube x={120} y={10} />
      <CeilingTube x={280} y={10} />

      {/* the door with the room number */}
      <rect x="14" y="70" width="52" height="102" rx="2" style={fill("bd-wood")} />
      <rect x="20" y="78" width="14" height="40" rx="1" style={{ fill: "#dfe9ef", opacity: 0.7 }} />
      <circle cx="58" cy="124" r="2.6" style={fill("bd-metal")} />
      <rect x="22" y="56" width="36" height="11" rx="2" style={fill("bd-metal")} />
      <SignText x={40} y={64.5} size={8}>2.14</SignText>

      {/* the whiteboard with the day's grammar: a verb at the end, after dass */}
      <rect x="100" y="46" width="170" height="82" rx="3" style={fill("bd-metal")} />
      <rect x="104" y="50" width="162" height="74" rx="2" style={{ fill: "#fbfbf7" }} />
      <SignText x={116} y={68} size={9} anchor="start" fillColour="var(--bd-accent-2)">
        Ich glaube, dass ...
      </SignText>
      <SignText x={116} y={86} size={8} anchor="start" fillColour="var(--bd-metal)">
        ... sie heute kommt.
      </SignText>
      <path d="M196 89 Q216 96 236 86" strokeWidth="1.6" fill="none" strokeLinecap="round" style={{ stroke: "var(--bd-accent-1)" }} />
      <rect x="116" y="100" width="60" height="2.4" rx="1" style={{ fill: "var(--bd-metal)", opacity: 0.35 }} />
      <rect x="116" y="108" width="84" height="2.4" rx="1" style={{ fill: "var(--bd-metal)", opacity: 0.35 }} />
      <rect x="110" y="128" width="150" height="4" rx="1.5" style={fill("bd-metal")} />
      <rect x="128" y="126" width="10" height="3" rx="1" style={fill("bd-accent-1")} />
      <rect x="142" y="126" width="10" height="3" rx="1" style={fill("bd-accent-2")} />

      <WallClock cx={300} cy={42} r={11} hour={[-3, -5]} minute={[0, -7]} />
      <SceneWindow x={318} y={62} w={66} h={70} />

      {/* a noticeboard with course notes */}
      <rect x="76" y="80" width="18" height="38" rx="1.5" style={{ fill: "var(--bd-accent-1)", opacity: 0.5 }} />
      <rect x="79" y="84" width="12" height="9" style={fill("bd-paper")} />
      <rect x="79" y="97" width="12" height="13" style={fill("bd-accent-3")} />

      <Table x={96} w={96} />
      <Table x={222} w={96} />
      <Chair x={116} />
      <Chair x={170} tone="bd-accent-1" />
      <Chair x={244} />
      <Chair x={298} tone="bd-accent-1" />
      {/* books and a mug on the tables */}
      <rect x="128" y="140" width="16" height="6" rx="1" style={fill("bd-accent-2")} />
      <rect x="130" y="136" width="14" height="4" rx="1" style={fill("bd-accent-3")} />
      <rect x="280" y="139" width="7" height="7" rx="1.5" style={fill("bd-accent-3")} />
    </g>
  );
}
