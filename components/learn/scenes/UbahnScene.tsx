import { CeilingTube, fill, Shadow, SignText, WallClock } from "./scene-parts";

/** A U-Bahn platform (underground, so the lights carry the night): a tiled wall with the station sign and a line map, adverts, ceiling tube lights, a clock, an Ausgang sign, a yellow train with its destination display, the tactile platform edge, a bench, a bin, a vending machine and a ticket validator. */
export function UbahnScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* tiles on the back wall */}
      {Array.from({ length: 6 }, (_, row) =>
        Array.from({ length: 14 }, (_, col) => (
          <rect key={`${row}-${col}`} x={col * 30 - (row % 2) * 15} y={row * 14 + 24} width="28" height="12" rx="1.5" style={{ fill: "var(--bd-paper)", opacity: 0.32 }} />
        )),
      )}
      {/* ceiling and lights */}
      <rect width="400" height="22" style={fill("bd-metal")} />
      <rect y="18" width="400" height="4" style={{ fill: "var(--bd-paper)", opacity: 0.3 }} />
      {[50, 150, 250, 350].map((x) => (
        <CeilingTube key={x} x={x} y={22} w={50} />
      ))}

      {/* the station sign with the line badge, a line map and a clock */}
      <rect x="112" y="36" width="176" height="26" rx="4" style={{ fill: "#2f5f9a" }} />
      <rect x="118" y="40" width="22" height="18" rx="3" style={fill("bd-accent-1")} />
      <SignText x={129} y={53} size={11}>U2</SignText>
      <SignText x={214} y={53} size={10.5}>Eberswalder Str.</SignText>
      <rect x="296" y="36" width="82" height="24" rx="3" style={fill("bd-paper")} />
      <path d="M302 52 L330 52 L338 44 L372 44" fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: "var(--bd-accent-1)" }} />
      {[302, 316, 330, 346, 362, 372].map((x, i) => (
        <circle key={x} cx={x} cy={i < 3 ? 52 : 44} r="2.4" style={{ fill: "var(--bd-paper)", stroke: "var(--bd-accent-1)", strokeWidth: 1.5 }} />
      ))}
      <WallClock cx={64} cy={50} r={13} hour={[3, -5]} minute={[-1, -9]} />
      <rect x="14" y="74" width="26" height="36" rx="2" style={fill("bd-wood-2")} />
      <rect x="17" y="77" width="20" height="30" style={{ fill: "var(--bd-accent-3)", opacity: 0.85 }} />
      <circle cx="27" cy="88" r="5" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
      <rect x="20" y="96" width="14" height="4" style={{ fill: "var(--bd-accent-1)", opacity: 0.85 }} />

      {/* the exit sign */}
      <rect x="322" y="64" width="60" height="14" rx="3" style={fill("bd-plant")} />
      <SignText x={355} y={74.5} size={9}>Ausgang</SignText>
      <path d="M326 71 L336 71 M333 68 L336 71 L333 74" fill="none" strokeWidth="1.4" strokeLinecap="round" style={{ stroke: "var(--bd-paper)" }} />

      {/* the train: yellow body, windows, two doors and a destination display */}
      <rect x="0" y="88" width="400" height="74" rx="6" style={fill("bd-accent-3")} />
      <rect x="0" y="148" width="400" height="5" style={{ fill: "var(--bd-wood-2)", opacity: 0.6 }} />
      <rect x="0" y="116" width="400" height="3" style={{ fill: "var(--bd-wood-2)", opacity: 0.25 }} />
      {[18, 118, 222, 318].map((x) => (
        <rect key={x} x={x} y="95" width="64" height="30" rx="4" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      ))}
      {[92, 292].map((x) => (
        <g key={x}>
          <rect x={x} y="93" width="22" height="56" rx="3" style={fill("bd-wood-2")} />
          <rect x={x + 4} y="99" width="14" height="44" rx="2" style={{ fill: "#dfe9ef", opacity: 0.8 }} />
          <rect x={x + 10.5} y="99" width="1" height="44" style={fill("bd-wood-2")} />
        </g>
      ))}
      <rect x="150" y="127" width="86" height="12" rx="2" style={{ fill: "#1c2430" }} />
      <SignText x={193} y={136.5} size={8} fillColour="var(--bd-accent-3)">U2 Pankow</SignText>

      {/* the platform, the tactile edge and the warning line */}
      <rect y="162" width="400" height="78" style={fill("bd-floor")} />
      <rect y="166" width="400" height="9" style={{ fill: "var(--bd-accent-3)", opacity: 0.9 }} />
      {Array.from({ length: 40 }, (_, i) => (
        <circle key={i} cx={5 + i * 10} cy="170.5" r="1.4" style={{ fill: "var(--bd-wood-2)", opacity: 0.55 }} />
      ))}
      <rect y="206" width="400" height="2" style={{ fill: "var(--bd-paper)", opacity: 0.3 }} />

      {/* furniture: a bench, a bin, a vending machine and a validator */}
      <rect x="232" y="188" width="88" height="8" rx="2" style={fill("bd-wood")} />
      <rect x="238" y="196" width="5" height="16" style={fill("bd-wood-2")} />
      <rect x="309" y="196" width="5" height="16" style={fill("bd-wood-2")} />
      <rect x="232" y="176" width="88" height="6" rx="2" style={fill("bd-wood")} />
      <Shadow cx={276} cy={214} rx={50} />
      <rect x="338" y="148" width="18" height="30" rx="3" style={fill("bd-metal")} />
      <rect x="340" y="146" width="14" height="4" rx="2" style={fill("bd-accent-2")} />
      <rect x="364" y="132" width="26" height="48" rx="3" style={fill("bd-accent-1")} />
      <rect x="368" y="136" width="18" height="22" rx="2" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      <rect x="368" y="164" width="18" height="4" rx="1" style={fill("bd-metal")} />
      <circle cx="372" cy="173" r="2" style={fill("bd-paper")} />
      <circle cx="381" cy="173" r="2" style={fill("bd-paper")} />
      <rect x="14" y="146" width="5" height="32" style={fill("bd-metal")} />
      <rect x="8" y="132" width="20" height="18" rx="3" style={fill("bd-accent-2")} />
      <SignText x={18} y={144} size={5.5}>Entwerten</SignText>
      <rect x="10" y="150" width="16" height="3" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(0.4 + var(--bd-lamp-o) * 0.5)" }} />
    </g>
  );
}
