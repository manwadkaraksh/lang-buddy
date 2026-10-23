const fill = (token: string) => ({ fill: `var(--${token})` });
const LAMP_LIT = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" };
const TEXT = { fontFamily: "var(--font-sans), sans-serif", fontWeight: 800 } as const;
const CLOCK_TICKS = [[0, -12.5], [6.25, -10.83], [10.83, -6.25], [12.5, 0], [10.83, 6.25], [6.25, 10.83], [0, 12.5], [-6.25, 10.83], [-10.83, 6.25], [-12.5, 0], [-10.83, -6.25], [-6.25, -10.83]];
const WINDOW = { fill: "#dfe9ef", opacity: 0.85 };

/** A train station platform: a roof with a skylight, a hanging clock and platform sign, a white express train, a departure board, a ticket machine and a bench. */
export function StationScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* the roof: a skylight with trusses and lamps */}
      <rect width="400" height="40" style={fill("bd-sky")} />
      <g style={{ transform: "translate(calc(320px + var(--bd-sun-x)), calc(18px + var(--bd-sun-y) * 0.3))", opacity: "var(--bd-sun-o)" }}>
        <circle r="8" style={fill("bd-sun")} />
      </g>
      <g style={{ transform: "translate(326px, 16px)", opacity: "var(--bd-moon-o)" }}>
        <circle r="6" style={{ fill: "#f4f1e4" }} />
        <circle cx="3" cy="-2" r="5" style={fill("bd-sky")} />
      </g>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
        <polygon key={i} points={`${i * 50},40 ${i * 50 + 25},0 ${i * 50 + 28},0 ${i * 50 + 6},40`} style={{ fill: "var(--bd-metal)", opacity: 0.8 }} />
      ))}
      <rect y="38" width="400" height="6" style={fill("bd-metal")} />
      {[60, 200, 340].map((x) => (
        <g key={x}>
          <rect x={x - 22} y="44" width="44" height="4" rx="2" style={LAMP_LIT} />
          <rect x={x - 34} y="46" width="68" height="26" rx="13" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.2)" }} />
        </g>
      ))}

      {/* the platform sign and the station clock */}
      <rect x="62" y="44" width="1.5" height="16" style={fill("bd-metal")} />
      <rect x="112" y="44" width="1.5" height="16" style={fill("bd-metal")} />
      <rect x="50" y="60" width="74" height="24" rx="4" style={fill("bd-accent-2")} />
      <text x="68" y="78" textAnchor="middle" fontSize="12" style={{ ...TEXT, fill: "var(--bd-paper)" }}>12</text>
      <text x="102" y="77" textAnchor="middle" fontSize="8" style={{ ...TEXT, fill: "var(--bd-paper)" }}>Gleis</text>
      <rect x="198" y="44" width="1.5" height="12" style={fill("bd-metal")} />
      <circle cx="199" cy="72" r="16" style={{ fill: "var(--bd-paper)" }} />
      <circle cx="199" cy="72" r="16" fill="none" strokeWidth="2.5" style={{ stroke: "var(--bd-wood-2)" }} />
      {CLOCK_TICKS.map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={199 + x} cy={72 + y} r="0.9" style={fill("bd-wood-2")} />
      ))}
      <path d="M199 72 L199 61 M199 72 L206 72" strokeWidth="1.8" strokeLinecap="round" fill="none" style={{ stroke: "var(--bd-wood-2)" }} />

      {/* the train: white carriages with a red stripe, windows and doors */}
      <rect x="0" y="92" width="290" height="60" rx="6" style={{ fill: "var(--bd-paper)" }} />
      <rect x="0" y="120" width="290" height="6" style={fill("bd-accent-1")} />
      {[14, 62, 150, 198, 246].map((x) => (
        <rect key={x} x={x} y="98" width="36" height="16" rx="3" style={WINDOW} />
      ))}
      {[104, 224].map((x) => (
        <g key={x}>
          <rect x={x - 4} y="96" width="22" height="54" rx="2" style={fill("bd-metal")} />
          <rect x={x - 1} y="100" width="16" height="30" rx="1.5" style={WINDOW} />
          <rect x={x + 6.5} y="100" width="1" height="30" style={fill("bd-metal")} />
        </g>
      ))}
      <rect x="0" y="152" width="290" height="6" style={fill("bd-metal")} />
      {[30, 140, 250].map((x) => (
        <circle key={x} cx={x} cy="158" r="5" style={fill("bd-wood-2")} />
      ))}
      <rect x="116" y="130" width="46" height="14" rx="2" style={{ fill: "var(--bd-wall)", opacity: 0.7 }} />
      <text x="139" y="140" textAnchor="middle" fontSize="7" style={{ ...TEXT, fill: "var(--bd-wood-2)" }}>ICE 503</text>

      {/* the departure board on a pole */}
      <rect x="306" y="62" width="4" height="100" style={fill("bd-metal")} />
      <rect x="292" y="56" width="62" height="42" rx="3" style={fill("bd-wood-2")} />
      <rect x="296" y="60" width="54" height="34" rx="1.5" style={{ fill: "#1c2430" }} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x="299" y={64 + i * 10} width="10" height="4" rx="1" style={{ fill: "var(--bd-accent-3)" }} />
          <rect x="313" y={64 + i * 10} width="22" height="4" rx="1" style={{ fill: "var(--bd-accent-3)", opacity: 0.85 }} />
          <rect x="338" y={64 + i * 10} width="8" height="4" rx="1" style={{ fill: "var(--bd-accent-1)" }} />
        </g>
      ))}

      {/* a ticket machine and a bench */}
      <rect x="362" y="104" width="34" height="62" rx="4" style={fill("bd-accent-1")} />
      <rect x="367" y="110" width="24" height="18" rx="2" style={LAMP_LIT} />
      <rect x="367" y="134" width="24" height="3" rx="1" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
      <rect x="373" y="142" width="12" height="5" rx="1" style={fill("bd-metal")} />
      <circle cx="372" cy="154" r="2.5" style={{ fill: "var(--bd-paper)" }} />
      <circle cx="381" cy="154" r="2.5" style={{ fill: "var(--bd-paper)" }} />
      <rect x="300" y="148" width="46" height="5" rx="2" style={fill("bd-wood")} />
      <rect x="304" y="153" width="4" height="13" style={fill("bd-wood-2")} />
      <rect x="338" y="153" width="4" height="13" style={fill("bd-wood-2")} />
      <rect x="302" y="138" width="42" height="5" rx="2" style={fill("bd-wood")} />

      {/* the platform: a yellow safety line and tile seams */}
      <rect y="166" width="400" height="74" style={fill("bd-floor")} />
      <rect y="168" width="400" height="5" style={fill("bd-accent-3")} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={i * 50 - 10} y="173" width="2" height="67" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
      ))}
      <rect y="206" width="400" height="2" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
      <rect x="40" y="152" width="14" height="22" rx="2" style={fill("bd-plant")} />
      <rect x="38" y="148" width="18" height="5" rx="2" style={fill("bd-metal")} />
    </g>
  );
}
