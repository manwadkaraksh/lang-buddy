import { CeilingTube, fill, Plant, Shadow, SignText, Skirting, WallClock } from "./scene-parts";

/** A row of joined waiting-room seats on a metal bar. */
function Seats({ x, n = 3, base = 178 }: { x: number; n?: number; base?: number }) {
  return (
    <g>
      <Shadow cx={x + n * 12} cy={base + 2} rx={n * 13} />
      <rect x={x} y={base - 16} width={n * 24} height="3" style={fill("bd-metal")} />
      <path d={`M${x + 4} ${base - 13} L${x + 4} ${base} M${x + n * 24 - 4} ${base - 13} L${x + n * 24 - 4} ${base}`} strokeWidth="2.4" style={{ stroke: "var(--bd-metal)" }} />
      {Array.from({ length: n }, (_, i) => (
        <g key={i}>
          <rect x={x + i * 24 + 2} y={base - 46} width="20" height="24" rx="4" style={fill("bd-accent-2")} />
          <rect x={x + i * 24 + 1} y={base - 24} width="22" height="8" rx="3" style={fill("bd-accent-2")} />
        </g>
      ))}
    </g>
  );
}

/** A government office (Amt): the screen that calls ticket numbers to counters, two counters with glass screens and forms, a ticket machine, waiting seats, a clock, a noticeboard and a plant. */
export function AmtScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {Array.from({ length: 4 }, (_, row) =>
        Array.from({ length: 10 }, (_, col) => (
          <rect key={`${row}-${col}`} x={col * 40} y={172 + row * 17} width="40" height="17" style={{ fill: "#000", opacity: (row + col) % 2 ? 0.05 : 0 }} />
        )),
      )}
      <Skirting />
      <CeilingTube x={100} y={8} />
      <CeilingTube x={300} y={8} />

      {/* the call screen: ticket 247 to counter 12 */}
      <rect x="150" y="24" width="100" height="40" rx="4" style={fill("bd-metal")} />
      <rect x="154" y="28" width="92" height="32" rx="2" style={{ fill: "#1f2a2e" }} />
      <SignText x={182} y={49} size={13} fillColour="var(--bd-lamp-colour)">247</SignText>
      <path d="M200 45 L212 45 M208 41 L212 45 L208 49" strokeWidth="1.8" fill="none" strokeLinecap="round" style={{ stroke: "var(--bd-lamp-colour)" }} />
      <SignText x={228} y={49} size={13} fillColour="var(--bd-lamp-colour)">12</SignText>

      {/* two counters with glass screens and number signs */}
      {[[120, "11"], [240, "12"]].map(([x, label]) => (
        <g key={label as string}>
          <rect x={(x as number) + 12} y="73" width="56" height="14" rx="2" style={fill("bd-accent-2")} />
          <SignText x={(x as number) + 40} y={83} size={8}>{`Schalter ${label}`}</SignText>
          <rect x={x as number} y="92" width="80" height="48" rx="2" style={{ fill: "#dfe9ef", opacity: 0.55 }} />
          <rect x={x as number} y="92" width="80" height="48" rx="2" fill="none" strokeWidth="2" style={{ stroke: "var(--bd-metal)" }} />
          <rect x={(x as number) + 26} y="128" width="28" height="12" rx="1" style={{ fill: "var(--bd-wall)" }} />
          <rect x={(x as number) - 6} y="140" width="92" height="8" rx="2" style={fill("bd-wood")} />
          <rect x={(x as number) - 2} y="148" width="84" height="24" style={fill("bd-wood-2")} />
          <rect x={(x as number) + 8} y="134" width="16" height="6" style={fill("bd-paper")} />
          <rect x={(x as number) + 10} y="132" width="16" height="6" style={{ fill: "var(--bd-paper)", opacity: 0.85 }} />
        </g>
      ))}

      {/* the ticket machine */}
      <Shadow cx={48} cy={176} rx={16} />
      <rect x="34" y="96" width="28" height="78" rx="4" style={fill("bd-metal")} />
      <rect x="38" y="102" width="20" height="16" rx="2" style={{ fill: "#dfe9ef" }} />
      <circle cx="48" cy="128" r="5" style={fill("bd-accent-1")} />
      <rect x="42" y="140" width="12" height="3" rx="1" style={{ fill: "#000", opacity: 0.3 }} />
      <rect x="44" y="142" width="8" height="8" style={fill("bd-paper")} />

      <WallClock cx={84} cy={50} r={11} hour={[4, -4]} minute={[0, -7]} />
      {/* a noticeboard with forms */}
      <rect x="338" y="56" width="44" height="40" rx="2" style={{ fill: "var(--bd-accent-1)", opacity: 0.5 }} />
      <rect x="343" y="61" width="14" height="18" style={fill("bd-paper")} />
      <rect x="362" y="62" width="14" height="12" style={fill("bd-paper")} />
      <rect x="350" y="82" width="20" height="9" style={fill("bd-accent-3")} />

      <Seats x={326} n={2} />
      <Plant x={92} base={176} h={34} />
    </g>
  );
}
