const fill = (token: string) => ({ fill: `var(--${token})` });
const LAMP_LIT = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" };
const TEXT = { fontFamily: "var(--font-sans), sans-serif", fontWeight: 800 } as const;

/** A dumbbell lying on a rack board: a bar with a weight at each end. */
function Dumbbell({ x, y, c }: { x: number; y: number; c: string }) {
  return (
    <g>
      <rect x={x} y={y + 2} width="14" height="3" style={fill("bd-metal")} />
      <rect x={x - 3} y={y - 1} width="5" height="9" rx="1.5" style={fill(c)} />
      <rect x={x + 12} y={y - 1} width="5" height="9" rx="1.5" style={fill(c)} />
    </g>
  );
}
function Kettlebell({ cx, b, c }: { cx: number; b: number; c: string }) {
  return (
    <g>
      <circle cx={cx} cy={b - 6} r="6.5" style={fill(c)} />
      <path d={`M${cx - 4} ${b - 10} a4 5 0 0 1 8 0`} fill="none" strokeWidth="2.2" style={{ stroke: "var(--bd-metal)" }} />
    </g>
  );
}

/** A gym: a mirror wall, a treadmill, a spin bike, a dumbbell rack, a punching bag, lockers, a clock, a medicine-ball corner and the reception desk. */
export function GymScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* ceiling, an air duct and lights */}
      <rect width="400" height="16" style={fill("bd-metal")} />
      <rect x="0" y="16" width="400" height="7" style={{ fill: "var(--bd-metal)", opacity: 0.55 }} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={20 + i * 52} y="16" width="2" height="7" style={{ fill: "var(--bd-paper)", opacity: 0.5 }} />
      ))}
      {[60, 200, 340].map((x) => (
        <g key={x}>
          <rect x={x - 30} y="23" width="60" height="5" rx="2.5" style={LAMP_LIT} />
          <rect x={x - 42} y="26" width="84" height="26" rx="13" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.2)" }} />
        </g>
      ))}

      {/* the studio name on a stripe */}
      <rect x="0" y="34" width="400" height="14" style={fill("bd-accent-2")} />
      <text x="200" y="45" textAnchor="middle" fontSize="11" style={{ ...TEXT, fill: "var(--bd-paper)" }}>FITNESS</text>

      {/* the mirror wall behind the machines */}
      <rect x="6" y="54" width="186" height="100" rx="3" style={{ fill: "#dfe9ef", opacity: 0.55 }} />
      {[34, 84, 134, 184].map((x) => (
        <polygon key={x} points={`${x},54 ${x + 12},54 ${x - 14},154 ${x - 26},154`} style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
      ))}
      <rect x="6" y="54" width="186" height="100" rx="3" fill="none" strokeWidth="2" style={{ stroke: "var(--bd-metal)" }} />

      {/* a treadmill with a belt, an upright, a screen and handrails */}
      <polygon points="14,150 92,150 100,162 6,162" style={fill("bd-metal")} />
      <rect x="12" y="146" width="82" height="6" rx="2" style={fill("bd-wood-2")} />
      <rect x="82" y="88" width="5" height="60" style={fill("bd-metal")} />
      <rect x="70" y="78" width="30" height="14" rx="3" style={fill("bd-wood-2")} />
      <rect x="74" y="81" width="22" height="7" rx="1.5" style={LAMP_LIT} />
      <path d="M72 96 L48 100 L46 122" fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: "var(--bd-metal)" }} />
      <rect x="40" y="119" width="12" height="3" rx="1.5" style={fill("bd-accent-1")} />

      {/* a spin bike with a flywheel, a seat and handlebars */}
      <circle cx="144" cy="132" r="15" style={{ fill: "var(--bd-metal)", opacity: 0.85 }} />
      <circle cx="144" cy="132" r="9" style={{ fill: "var(--bd-paper)", opacity: 0.55 }} />
      <circle cx="144" cy="132" r="3" style={fill("bd-accent-1")} />
      <path d="M144 132 L160 100 M144 132 L126 104 M160 100 L172 100" fill="none" strokeWidth="3.5" strokeLinecap="round" style={{ stroke: "var(--bd-wood-2)" }} />
      <rect x="116" y="100" width="20" height="5" rx="2.5" style={fill("bd-wood")} />
      <rect x="168" y="96" width="12" height="4" rx="2" style={fill("bd-wood")} />
      <rect x="126" y="154" width="38" height="4" rx="2" style={fill("bd-wood-2")} />

      {/* a rack with dumbbells and kettlebells */}
      <rect x="200" y="106" width="64" height="4" style={fill("bd-metal")} />
      <rect x="200" y="132" width="64" height="4" style={fill("bd-metal")} />
      <rect x="202" y="106" width="4" height="54" style={fill("bd-metal")} />
      <rect x="258" y="106" width="4" height="54" style={fill("bd-metal")} />
      {[0, 1, 2].map((i) => (
        <Dumbbell key={i} x={210 + i * 17} y={98} c={["bd-accent-1", "bd-accent-3", "bd-plant"][i]} />
      ))}
      {[0, 1, 2].map((i) => (
        <Dumbbell key={`b${i}`} x={210 + i * 17} y={124} c={["bd-plant", "bd-accent-1", "bd-accent-3"][i]} />
      ))}
      <Kettlebell cx={216} b={160} c="bd-metal" />
      <Kettlebell cx={236} b={160} c="bd-wood-2" />
      <Kettlebell cx={254} b={160} c="bd-metal" />

      {/* a punching bag on a chain */}
      <rect x="283" y="23" width="2" height="30" style={fill("bd-metal")} />
      <rect x="274" y="52" width="20" height="62" rx="8" style={fill("bd-accent-1")} />
      <rect x="274" y="62" width="20" height="4" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
      <rect x="274" y="96" width="20" height="4" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />

      {/* a wall clock and a motivational poster */}
      <circle cx="318" cy="72" r="12" style={{ fill: "var(--bd-paper)" }} />
      <circle cx="318" cy="72" r="12" fill="none" strokeWidth="2" style={{ stroke: "var(--bd-metal)" }} />
      <path d="M318 72 L318 64 M318 72 L324 75" strokeWidth="1.8" strokeLinecap="round" fill="none" style={{ stroke: "var(--bd-wood-2)" }} />
      <rect x="338" y="56" width="28" height="38" rx="2" style={fill("bd-wood-2")} />
      <rect x="341" y="59" width="22" height="32" style={{ fill: "var(--bd-accent-3)", opacity: 0.7 }} />
      <circle cx="352" cy="70" r="5" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
      <rect x="345" y="77" width="14" height="12" rx="2" style={{ fill: "var(--bd-accent-1)", opacity: 0.8 }} />

      {/* the lockers with a sign */}
      <rect x="290" y="108" width="36" height="52" rx="2" style={fill("bd-metal")} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <rect x={293 + i * 11} y="111" width="9" height="46" rx="1" style={fill("bd-accent-2")} />
          <rect x={295 + i * 11} y="116" width="5" height="1.5" style={{ fill: "var(--bd-paper)", opacity: 0.7 }} />
          <rect x={295 + i * 11} y="119" width="5" height="1.5" style={{ fill: "var(--bd-paper)", opacity: 0.7 }} />
          <rect x={299 + i * 11} y="132" width="1.5" height="6" rx="0.7" style={{ fill: "var(--bd-paper)" }} />
        </g>
      ))}
      <rect x="288" y="98" width="40" height="9" rx="2" style={fill("bd-accent-3")} />
      <text x="308" y="105" textAnchor="middle" fontSize="6.5" style={{ ...TEXT, fill: "#4a3d1c" }}>Umkleide</text>

      {/* the reception desk with a monitor, a clipboard and a flyer stand */}
      <rect x="330" y="122" width="70" height="68" rx="3" style={fill("bd-wood")} />
      <rect x="330" y="122" width="70" height="8" style={fill("bd-wood-2")} />
      <rect x="340" y="94" width="32" height="24" rx="3" style={fill("bd-metal")} />
      <rect x="343" y="97" width="26" height="17" rx="1.5" style={LAMP_LIT} />
      <rect x="352" y="118" width="8" height="5" style={fill("bd-metal")} />
      <rect x="378" y="110" width="16" height="12" rx="2" style={fill("bd-accent-2")} />
      <rect x="380" y="112" width="12" height="3" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
      <rect x="380" y="117" width="8" height="2" style={{ fill: "var(--bd-paper)", opacity: 0.7 }} />
      <text x="365" y="146" textAnchor="middle" fontSize="8" style={{ ...TEXT, fill: "var(--bd-wood-2)" }}>Rezeption</text>
      <rect x="338" y="154" width="54" height="14" rx="2" style={{ fill: "var(--bd-wall)", opacity: 0.6 }} />

      {/* the rubber floor with mats, a medicine-ball corner and a plant */}
      <rect y="162" width="400" height="78" style={fill("bd-floor")} />
      <rect y="192" width="400" height="2" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
      <rect x="0" y="162" width="330" height="5" style={{ fill: "var(--bd-wood-2)", opacity: 0.7 }} />
      <rect x="28" y="206" width="72" height="12" rx="3" style={{ fill: "var(--bd-accent-2)", opacity: 0.8 }} />
      <rect x="104" y="212" width="60" height="12" rx="3" style={{ fill: "var(--bd-plant)", opacity: 0.8 }} />
      {[0, 1, 2].map((i) => (
        <g key={i}>
          <circle cx={186 + i * 15} cy="214" r="7" style={fill(i === 1 ? "bd-accent-1" : "bd-accent-3")} />
          <path d={`M${179 + i * 15} 214 h14`} strokeWidth="1" style={{ stroke: "var(--bd-wood-2)", opacity: 0.5 }} />
        </g>
      ))}
      {/* a weight bench with a barbell on a mat, and gym shoes */}
      <rect x="232" y="222" width="96" height="10" rx="3" style={{ fill: "var(--bd-accent-1)", opacity: 0.6 }} />
      <rect x="246" y="206" width="62" height="8" rx="3" style={fill("bd-wood-2")} />
      <rect x="256" y="214" width="4" height="10" style={fill("bd-metal")} />
      <rect x="294" y="214" width="4" height="10" style={fill("bd-metal")} />
      <rect x="238" y="196" width="84" height="3" rx="1.5" style={fill("bd-metal")} />
      <rect x="240" y="188" width="6" height="19" rx="2" style={fill("bd-wood-2")} />
      <rect x="314" y="188" width="6" height="19" rx="2" style={fill("bd-wood-2")} />
      <rect x="236" y="192" width="4" height="11" rx="1.5" style={fill("bd-metal")} />
      <rect x="320" y="192" width="4" height="11" rx="1.5" style={fill("bd-metal")} />
      <rect x="96" y="226" width="14" height="7" rx="3" style={fill("bd-accent-3")} />
      <rect x="113" y="226" width="14" height="7" rx="3" style={fill("bd-accent-3")} />
      <rect x="352" y="206" width="16" height="14" rx="2" style={fill("bd-wood")} />
      {[[356, 196], [362, 190], [368, 198]].map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="6" ry="11" style={{ fill: "var(--bd-plant)", opacity: 0.9 }} />
      ))}
    </g>
  );
}
