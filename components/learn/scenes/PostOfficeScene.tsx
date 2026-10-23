const fill = (token: string) => ({ fill: `var(--${token})` });
const LAMP_LIT = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" };
const TEXT = { fontFamily: "var(--font-sans), sans-serif", fontWeight: 800 } as const;

/** A parcel with tape and an address label. */
function Parcel({ x, b, w, h }: { x: number; b: number; w: number; h: number }) {
  return (
    <g>
      <rect x={x} y={b - h} width={w} height={h} rx="1.5" style={fill("bd-wood")} />
      <rect x={x + w / 2 - 1.5} y={b - h} width="3" height={h} style={{ fill: "var(--bd-paper)", opacity: 0.55 }} />
      <rect x={x + 3} y={b - h + 4} width={Math.min(14, w - 8)} height="7" rx="1" style={{ fill: "var(--bd-paper)" }} />
    </g>
  );
}

/** A post office: a yellow banner, parcel shelves, a counter with a glass screen and scales, a packstation, a postbox and a queue rope. */
export function PostOfficeScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* ceiling and lights */}
      <rect width="400" height="16" style={fill("bd-metal")} />
      {[70, 200, 330].map((x) => (
        <g key={x}>
          <rect x={x - 28} y="16" width="56" height="5" rx="2.5" style={LAMP_LIT} />
          <rect x={x - 40} y="20" width="80" height="30" rx="15" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.2)" }} />
        </g>
      ))}

      {/* the yellow banner */}
      <rect x="0" y="26" width="400" height="22" style={fill("bd-accent-3")} />
      <text x="40" y="42" textAnchor="middle" fontSize="13" style={{ ...TEXT, fill: "#4a3d1c" }}>Post</text>
      <text x="200" y="41" textAnchor="middle" fontSize="9" style={{ ...TEXT, fill: "#4a3d1c" }}>Briefe · Pakete · Briefmarken</text>

      {/* parcel shelves on the back wall */}
      <rect x="8" y="58" width="150" height="100" rx="3" style={fill("bd-wood-2")} />
      <rect x="12" y="62" width="142" height="92" rx="2" style={{ fill: "var(--bd-wall)", opacity: 0.55 }} />
      {[92, 124, 156].map((b) => (
        <rect key={b} x="12" y={b - 2} width="142" height="3.5" style={fill("bd-metal")} />
      ))}
      <Parcel x={16} b={90} w={26} h={22} />
      <Parcel x={46} b={90} w={20} h={16} />
      <Parcel x={70} b={90} w={30} h={26} />
      <Parcel x={104} b={90} w={22} h={14} />
      <Parcel x={130} b={90} w={20} h={20} />
      <Parcel x={16} b={122} w={34} h={24} />
      <Parcel x={54} b={122} w={22} h={18} />
      <Parcel x={80} b={122} w={28} h={22} />
      <Parcel x={112} b={122} w={38} h={26} />
      <Parcel x={18} b={154} w={24} h={20} />
      <Parcel x={48} b={154} w={36} h={26} />
      <Parcel x={90} b={154} w={26} h={16} />
      <Parcel x={122} b={154} w={26} h={22} />

      {/* the packstation: a wall of yellow lockers with a screen */}
      <rect x="170" y="58" width="92" height="100" rx="3" style={fill("bd-metal")} />
      {Array.from({ length: 3 }, (_, row) =>
        Array.from({ length: 4 }, (_, col) => (
          <g key={`${row}-${col}`}>
            <rect x={174 + col * 22} y={80 + row * 26} width="20" height="24" rx="1.5" style={fill("bd-accent-3")} />
            <circle cx={192 + col * 22} cy={92 + row * 26} r="1.5" style={fill("bd-wood-2")} />
          </g>
        )),
      )}
      <rect x="174" y="62" width="84" height="14" rx="2" style={fill("bd-wood-2")} />
      <rect x="177" y="64" width="38" height="10" rx="1.5" style={LAMP_LIT} />
      <text x="240" y="73" textAnchor="middle" fontSize="7" style={{ ...TEXT, fill: "var(--bd-paper)" }}>Packstation</text>

      {/* the counter with a glass screen, a scale and a window sign */}
      <rect x="276" y="64" width="124" height="76" style={{ fill: "#dfe9ef", opacity: 0.45 }} />
      <rect x="276" y="64" width="124" height="76" fill="none" strokeWidth="2" style={{ stroke: "var(--bd-metal)" }} />
      <rect x="326" y="64" width="2" height="76" style={fill("bd-metal")} />
      <rect x="292" y="52" width="24" height="12" rx="2" style={fill("bd-accent-1")} />
      <text x="304" y="61" textAnchor="middle" fontSize="8" style={{ ...TEXT, fill: "var(--bd-paper)" }}>1</text>
      <rect x="346" y="52" width="24" height="12" rx="2" style={fill("bd-accent-2")} />
      <text x="358" y="61" textAnchor="middle" fontSize="8" style={{ ...TEXT, fill: "var(--bd-paper)" }}>2</text>
      <rect x="270" y="138" width="130" height="52" rx="3" style={fill("bd-wood")} />
      <rect x="270" y="138" width="130" height="7" style={fill("bd-wood-2")} />
      <rect x="296" y="124" width="26" height="14" rx="2" style={fill("bd-metal")} />
      <rect x="300" y="126" width="12" height="5" rx="1" style={LAMP_LIT} />
      <rect x="338" y="116" width="18" height="22" rx="1.5" style={{ fill: "var(--bd-paper)" }} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={341 + i * 4.4} y="121" width="3.4" height="3.4" style={fill(i === 1 ? "bd-accent-1" : "bd-accent-3")} />
      ))}

      {/* a yellow postbox by the door */}
      <rect x="170" y="140" width="34" height="48" rx="14" style={fill("bd-accent-3")} />
      <rect x="176" y="150" width="22" height="3.5" rx="1.5" style={fill("bd-wood-2")} />
      <rect x="176" y="164" width="22" height="10" rx="2" style={{ fill: "var(--bd-paper)", opacity: 0.75 }} />
      <rect x="180" y="188" width="6" height="6" style={fill("bd-wood-2")} />
      <rect x="192" y="188" width="6" height="6" style={fill("bd-wood-2")} />

      {/* the tiled floor and a queue rope */}
      <rect y="190" width="400" height="50" style={fill("bd-floor")} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={i * 50 - 10} y="190" width="2" height="50" style={{ fill: "var(--bd-paper)", opacity: 0.4 }} />
      ))}
      <rect y="214" width="400" height="2" style={{ fill: "var(--bd-paper)", opacity: 0.4 }} />
      {[24, 104].map((x) => (
        <g key={x}>
          <rect x={x} y="176" width="3" height="40" style={fill("bd-metal")} />
          <circle cx={x + 1.5} cy="175" r="4" style={fill("bd-accent-1")} />
        </g>
      ))}
      <path d="M26 178 Q64 196 106 178" fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: "var(--bd-accent-1)" }} />
    </g>
  );
}
