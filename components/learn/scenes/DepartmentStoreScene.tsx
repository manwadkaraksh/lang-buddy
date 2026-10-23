const fill = (token: string) => ({ fill: `var(--${token})` });
const LAMP_LIT = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" };
const COLOURS = ["bd-accent-1", "bd-accent-2", "bd-accent-3", "bd-plant", "bd-wood"];
const pick = (i: number) => COLOURS[i % COLOURS.length];
const TEXT = { fontFamily: "var(--font-sans), sans-serif", fontWeight: 800 } as const;

/** A coat on a hanger, hung from the rail at y = `rail`. */
function Coat({ x, rail, c, h = 44 }: { x: number; rail: number; c: string; h?: number }) {
  return (
    <g>
      <path d={`M${x + 6.5} ${rail} v4 m-5 3 l5 -3 l5 3`} fill="none" strokeWidth="1.2" style={{ stroke: "var(--bd-metal)" }} />
      <path d={`M${x} ${rail + 8} L${x + 6.5} ${rail + 5} L${x + 13} ${rail + 8} L${x + 14} ${rail + h} L${x - 1} ${rail + h} Z`} style={fill(c)} />
      <rect x={x + 6} y={rail + 8} width="1.2" height={h - 8} style={{ fill: "var(--bd-paper)", opacity: 0.55 }} />
    </g>
  );
}
/** A stack of folded jumpers on a shelf board whose top is at `b`. */
function Stack({ x, b, colours }: { x: number; b: number; colours: string[] }) {
  return (
    <g>
      {colours.map((c, i) => (
        <rect key={i} x={x} y={b - 6 * (i + 1)} width="22" height="6" rx="1.5" style={{ ...fill(c), stroke: "var(--bd-wall)", strokeWidth: 0.6 }} />
      ))}
    </g>
  );
}
function Shoe({ x, b, c }: { x: number; b: number; c: string }) {
  return (
    <g>
      <path d={`M${x} ${b} v-9 l7 0 l3 4 l8 2 v3 z`} style={fill(c)} />
      <rect x={x} y={b - 2} width="18" height="2" style={fill("bd-wood-2")} />
    </g>
  );
}
function Handbag({ x, b, c }: { x: number; b: number; c: string }) {
  return (
    <g>
      <path d={`M${x + 4} ${b - 11} a5 6 0 0 1 10 0`} fill="none" strokeWidth="1.5" style={{ stroke: "var(--bd-wood-2)" }} />
      <rect x={x} y={b - 12} width="18" height="12" rx="2.5" style={fill(c)} />
      <rect x={x + 7} y={b - 8} width="4" height="3" rx="1" style={{ fill: "var(--bd-paper)" }} />
    </g>
  );
}
function Perfume({ x, b, c }: { x: number; b: number; c: string }) {
  return (
    <g>
      <rect x={x} y={b - 11} width="9" height="11" rx="2" style={{ ...fill(c), opacity: 0.9 }} />
      <rect x={x + 3} y={b - 15} width="3" height="5" style={fill("bd-metal")} />
      <rect x={x + 2} y={b - 7} width="5" height="3" rx="1" style={{ fill: "var(--bd-paper)", opacity: 0.85 }} />
    </g>
  );
}
function Mannequin({ x, c, scarf, dress }: { x: number; c: string; scarf: string; dress?: boolean }) {
  return (
    <g>
      <ellipse cx={x} cy="174" rx="18" ry="4.5" style={{ fill: "var(--bd-metal)", opacity: 0.7 }} />
      <rect x={x - 2} y="108" width="4" height="66" style={fill("bd-metal")} />
      {dress ? (
        <path d={`M${x - 10} 84 Q${x} 78 ${x + 10} 84 L${x + 8} 100 L${x + 20} 142 L${x - 20} 142 L${x - 8} 100 Z`} style={fill(c)} />
      ) : (
        <path d={`M${x - 16} 84 Q${x} 76 ${x + 16} 84 L${x + 20} 134 L${x - 20} 134 Z`} style={fill(c)} />
      )}
      <ellipse cx={x} cy="70" rx="6.5" ry="8.5" style={{ fill: "var(--bd-paper)" }} />
      <rect x={x - 9} y="78" width="18" height="6" rx="3" style={fill(scarf)} />
    </g>
  );
}

/** A department store floor: hanging signs, a poster, a coat rail, two mannequins, shelves of bags, jumpers, shoes and perfume, a fitting room and a cash desk. */
export function DepartmentStoreScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* ceiling and lights */}
      <rect width="400" height="18" style={fill("bd-metal")} />
      {[60, 200, 340].map((x) => (
        <g key={x}>
          <rect x={x - 26} y="18" width="52" height="5" rx="2.5" style={LAMP_LIT} />
          <rect x={x - 38} y="22" width="76" height="30" rx="15" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.2)" }} />
        </g>
      ))}
      {/* the hanging signs */}
      {[40, 100, 296, 352].map((x) => (
        <rect key={x} x={x} y="18" width="1.5" height="12" style={fill("bd-metal")} />
      ))}
      <rect x="22" y="30" width="96" height="18" rx="4" style={fill("bd-accent-1")} />
      <text x="70" y="43" textAnchor="middle" fontSize="11" style={{ ...TEXT, fill: "var(--bd-paper)" }}>Damenmode</text>
      <rect x="278" y="30" width="92" height="18" rx="4" style={fill("bd-accent-2")} />
      <text x="324" y="43" textAnchor="middle" fontSize="11" style={{ ...TEXT, fill: "var(--bd-paper)" }}>Schuhe</text>

      {/* a large fashion poster on the back wall */}
      <rect x="142" y="58" width="76" height="96" rx="3" style={fill("bd-wood-2")} />
      <rect x="146" y="62" width="68" height="88" rx="2" style={{ fill: "var(--bd-accent-3)", opacity: 0.5 }} />
      <circle cx="180" cy="96" r="14" style={{ fill: "var(--bd-paper)", opacity: 0.7 }} />
      <rect x="156" y="112" width="48" height="38" rx="4" style={{ fill: "var(--bd-accent-1)", opacity: 0.55 }} />

      {/* the coat rail on the left */}
      <rect x="8" y="66" width="2.5" height="110" style={fill("bd-metal")} />
      <rect x="128" y="66" width="2.5" height="110" style={fill("bd-metal")} />
      <rect x="8" y="66" width="122" height="3" rx="1.5" style={fill("bd-metal")} />
      {Array.from({ length: 7 }, (_, i) => (
        <Coat key={i} x={15 + i * 16.5} rail={69} c={pick(i + 1)} h={i % 3 === 0 ? 50 : 44} />
      ))}
      <rect x="8" y="132" width="122" height="2.5" rx="1" style={fill("bd-metal")} />
      {Array.from({ length: 7 }, (_, i) => (
        <Coat key={`b${i}`} x={15 + i * 16.5} rail={134} c={pick(i + 3)} h={30} />
      ))}

      {/* two mannequins: a coat and scarf, and a dress */}
      <Mannequin x={158} c="bd-accent-2" scarf="bd-accent-3" />
      <Mannequin x={196} c="bd-accent-1" scarf="bd-paper" dress />

      {/* the shelf unit: handbags, jumpers, shoes and perfume */}
      <rect x="226" y="54" width="92" height="122" rx="3" style={fill("bd-wood-2")} />
      <rect x="230" y="58" width="84" height="114" rx="2" style={{ fill: "var(--bd-wall)", opacity: 0.55 }} />
      {[88, 120, 152].map((b) => (
        <rect key={b} x="230" y={b} width="84" height="3.5" style={fill("bd-metal")} />
      ))}
      <Handbag x={236} b={88} c="bd-accent-1" />
      <Handbag x={258} b={88} c="bd-plant" />
      <Handbag x={280} b={88} c="bd-accent-3" />
      <Stack x={236} b={120} colours={["bd-accent-1", "bd-plant", "bd-accent-3", "bd-accent-2"]} />
      <Stack x={262} b={120} colours={["bd-accent-2", "bd-accent-1", "bd-wood"]} />
      <Stack x={288} b={120} colours={["bd-accent-3", "bd-plant", "bd-accent-1"]} />
      <Shoe x={236} b={152} c="bd-accent-1" />
      <Shoe x={258} b={152} c="bd-accent-3" />
      <Shoe x={280} b={152} c="bd-plant" />
      {[0, 1, 2, 3, 4].map((i) => (
        <Perfume key={i} x={236 + i * 15} b={171} c={pick(i)} />
      ))}

      {/* the fitting room curtain */}
      <rect x="326" y="56" width="32" height="120" rx="3" style={fill("bd-wood-2")} />
      <rect x="329" y="62" width="26" height="114" style={fill("bd-accent-2")} />
      {[0, 1, 2].map((i) => (
        <rect key={i} x={332 + i * 8} y="62" width="2.5" height="114" style={{ fill: "var(--bd-wall)", opacity: 0.35 }} />
      ))}
      <rect x="326" y="56" width="32" height="6" rx="2" style={fill("bd-metal")} />

      {/* the cash desk with a till and a sale banner above it */}
      <rect x="364" y="114" width="36" height="62" rx="3" style={fill("bd-wood")} />
      <rect x="364" y="114" width="36" height="6" style={fill("bd-metal")} />
      <rect x="370" y="100" width="18" height="14" rx="2" style={fill("bd-metal")} />
      <rect x="373" y="103" width="12" height="6" rx="1" style={{ fill: "var(--bd-lamp-colour)", opacity: 0.9 }} />
      <rect x="360" y="58" width="40" height="18" rx="3" style={fill("bd-accent-1")} />
      <text x="380" y="71" textAnchor="middle" fontSize="11" style={{ ...TEXT, fill: "var(--bd-paper)" }}>SALE</text>
      <text x="382" y="170" textAnchor="middle" fontSize="8" style={{ ...TEXT, fill: "var(--bd-paper)" }}>Kasse</text>

      {/* the carpeted floor and a table of folded T-shirts */}
      <rect y="176" width="400" height="64" style={fill("bd-floor")} />
      <rect y="206" width="400" height="2" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
      <ellipse cx="60" cy="214" rx="34" ry="8" style={{ fill: "var(--bd-wood-2)", opacity: 0.85 }} />
      {[0, 1, 2, 3].map((i) => (
        <rect key={i} x={36 + i * 14} y={204 - (i % 2) * 3} width="12" height="6" rx="1.5" style={fill(pick(i + 2))} />
      ))}
    </g>
  );
}
