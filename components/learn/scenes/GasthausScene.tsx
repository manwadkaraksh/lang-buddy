import { SceneWindow } from "./SceneWindow";
import { Boards, fill, Frame, Glow, LAMP_LIT, PendantLamp, Shadow, SignText } from "./scene-parts";

function Chair({ x }: { x: number }) {
  return (
    <g>
      <rect x={x} y="156" width="24" height="5" rx="2" style={fill("bd-wood")} />
      <rect x={x} y="128" width="4" height="40" rx="1" style={fill("bd-wood-2")} />
      <rect x={x + 20} y="156" width="4" height="26" style={fill("bd-wood-2")} />
      <rect x={x} y="130" width="22" height="4" rx="1.5" style={fill("bd-wood-2")} />
      <rect x={x} y="140" width="22" height="3" rx="1.5" style={fill("bd-wood-2")} />
      <rect x={x + 2} y="161" width="3" height="22" style={fill("bd-wood-2")} />
    </g>
  );
}

/** The Gasthaus: panelled wall and beams, antlers and a cuckoo clock, a window with checked curtains, a bar with beer taps and mugs, a menu stand, pendant lamps, and a table laid with a checked cloth, plates, glasses, a candle and a reserved card. */
export function GasthausScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="110" width="400" height="62" style={fill("bd-wood")} />
      <rect y="106" width="400" height="6" style={fill("bd-wood-2")} />
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={i * 50 + 6} y="118" width="38" height="46" rx="2" style={{ fill: "var(--bd-wood-2)", opacity: 0.45 }} />
      ))}
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <Boards />
      <rect y="26" width="400" height="9" style={fill("bd-wood-2")} />
      {[40, 150, 260, 370].map((x) => (
        <rect key={x} x={x} y="26" width="9" height="86" style={{ fill: "var(--bd-wood-2)", opacity: 0.55 }} />
      ))}

      {/* the sign over the door, and a cuckoo clock and antlers on the wall */}
      <rect x="164" y="38" width="72" height="16" rx="3" style={fill("bd-wood-2")} />
      <SignText x={200} y={50} size={10}>Gasthaus</SignText>
      <path d="M20 66 L32 62 L44 66" fill="none" strokeWidth="2.5" strokeLinecap="round" style={{ stroke: "var(--bd-wood-2)" }} />
      <rect x="26" y="66" width="14" height="14" rx="4" style={fill("bd-wood-2")} />
      <path d="M22 62 L14 48 M22 62 L22 44 M22 62 L30 48 M40 62 L48 48 M40 62 L40 44 M40 62 L32 48" fill="none" strokeWidth="2.2" strokeLinecap="round" style={{ stroke: "var(--bd-paper)", opacity: 0.9 }} />
      <path d="M338 70 L360 70 L364 62 L334 62 Z" style={fill("bd-wood-2")} />
      <rect x="338" y="70" width="22" height="26" rx="2" style={fill("bd-wood")} />
      <circle cx="349" cy="82" r="7" style={fill("bd-paper")} />
      <path d="M349 82 L349 77 M349 82 L353 83" strokeWidth="1.4" strokeLinecap="round" style={{ stroke: "var(--bd-wood-2)" }} />
      <rect x="346" y="96" width="2" height="10" style={fill("bd-metal")} />
      <ellipse cx="347" cy="108" rx="4" ry="3" style={fill("bd-metal")} />

      {/* window with checked curtains */}
      <SceneWindow x={160} y={62} w={80} h={40} sill={false} />
      <path d="M150 58 L172 58 L168 106 L150 106 Z" style={fill("bd-accent-1")} />
      <path d="M250 58 L228 58 L232 106 L250 106 Z" style={fill("bd-accent-1")} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="152" y={62 + i * 14} width="16" height="6" style={{ fill: "var(--bd-paper)", opacity: 0.5 }} />
          <rect x="232" y={62 + i * 14} width="16" height="6" style={{ fill: "var(--bd-paper)", opacity: 0.5 }} />
        </g>
      ))}
      <Frame x={64} y={56} w={30} h={38} tone="bd-plant" />
      <Frame x={300} y={52} w={28} h={34} tone="bd-accent-2" />

      {/* the bar with taps and mugs, on the far right */}
      <rect x="362" y="120" width="38" height="52" rx="3" style={fill("bd-wood")} />
      <rect x="362" y="116" width="38" height="6" rx="2" style={fill("bd-wood-2")} />
      <rect x="370" y="100" width="22" height="16" rx="2" style={fill("bd-metal")} />
      {[0, 1].map((i) => (
        <rect key={i} x={374 + i * 10} y="108" width="3" height="10" rx="1.5" style={fill("bd-accent-3")} />
      ))}
      <rect x="365" y="104" width="9" height="12" rx="2" style={{ fill: "var(--bd-accent-3)", opacity: 0.9 }} />
      <rect x="365" y="104" width="9" height="4" rx="2" style={{ fill: "#fff", opacity: 0.9 }} />
      <path d="M374 108 q4 0 0 6" fill="none" strokeWidth="1.6" style={{ stroke: "var(--bd-paper)" }} />

      {/* a menu stand by the door */}
      <rect x="20" y="146" width="3" height="26" style={fill("bd-wood-2")} />
      <rect x="40" y="146" width="3" height="26" style={fill("bd-wood-2")} />
      <rect x="14" y="112" width="36" height="38" rx="2" style={fill("bd-wood-2")} />
      <rect x="18" y="116" width="28" height="30" style={{ fill: "#3a4a44" }} />
      <SignText x={32} y={128} size={7} fillColour="#e9efe9">Speisekarte</SignText>
      <rect x="22" y="134" width="20" height="1.5" style={{ fill: "#e9efe9", opacity: 0.7 }} />
      <rect x="22" y="139" width="16" height="1.5" style={{ fill: "#e9efe9", opacity: 0.7 }} />

      {/* the table, laid with a checked cloth, with chairs either side */}
      <Chair x={80} />
      <Chair x={296} />
      <rect x="92" y="150" width="216" height="12" rx="3" style={fill("bd-accent-1")} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={98 + i * 24} y="150" width="12" height="12" style={{ fill: "var(--bd-paper)", opacity: 0.7 }} />
      ))}
      <rect x="104" y="162" width="6" height="42" style={fill("bd-wood-2")} />
      <rect x="290" y="162" width="6" height="42" style={fill("bd-wood-2")} />
      <Shadow cx={200} cy={206} rx={104} ry={4} />
      {[140, 260].map((cx) => (
        <g key={cx}>
          <ellipse cx={cx} cy="148" rx="16" ry="4" style={{ fill: "var(--bd-paper)" }} />
          <ellipse cx={cx} cy="147.5" rx="9" ry="2.2" style={{ fill: "var(--bd-wood)", opacity: 0.35 }} />
          <rect x={cx - 24} y="143" width="2" height="9" style={fill("bd-metal")} />
          <rect x={cx + 22} y="143" width="2" height="9" style={fill("bd-metal")} />
        </g>
      ))}
      <rect x="190" y="132" width="10" height="18" rx="2" style={{ fill: "var(--bd-accent-3)", opacity: 0.9 }} />
      <rect x="190" y="132" width="10" height="4" rx="2" style={{ fill: "#fff", opacity: 0.85 }} />
      <rect x="208" y="136" width="9" height="14" rx="2" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      <rect x="226" y="136" width="9" height="14" rx="2" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      <rect x="167" y="138" width="12" height="12" rx="1.5" style={fill("bd-paper")} />
      <SignText x={173} y={146} size={4.5} fillColour="var(--bd-accent-1)">Reserviert</SignText>
      {/* a candle with its own small flame */}
      <rect x="150" y="140" width="4" height="10" style={fill("bd-paper")} />
      <ellipse cx="152" cy="138" rx="2" ry="3.4" style={LAMP_LIT} />
      <Glow cx={152} cy={138} r={20} strength={0.45} />

      <PendantLamp x={70} top={35} drop={22} shade="bd-accent-3" width={28} />
      <PendantLamp x={330} top={35} drop={22} shade="bd-accent-3" width={28} />
    </g>
  );
}
