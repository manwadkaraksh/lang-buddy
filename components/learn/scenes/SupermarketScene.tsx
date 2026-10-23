import { CeilingTube, SignText } from "./scene-parts";
const fill = (token: string) => ({ fill: `var(--${token})` });
const GLASS = { fill: "#dfe9ef", opacity: 0.8 };
const COLOURS = ["bd-accent-1", "bd-accent-2", "bd-accent-3", "bd-plant"];
const pick = (i: number) => COLOURS[i % COLOURS.length];

/* Products. Each sits on a shelf board: `b` is the y of the board's top, `x` the left edge. */
function Bottle({ x, b, h = 28, c }: { x: number; b: number; h?: number; c: string }) {
  return (
    <g>
      <rect x={x} y={b - h + 9} width="10" height={h - 9} rx="3" style={fill(c)} />
      <rect x={x + 3.5} y={b - h + 1} width="3" height="10" style={fill(c)} />
      <rect x={x + 3} y={b - h - 1} width="4" height="3" rx="1" style={fill("bd-metal")} />
      <rect x={x + 1.5} y={b - h * 0.5} width="7" height={h * 0.28} rx="1" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
    </g>
  );
}
function Can({ x, b, c }: { x: number; b: number; c: string }) {
  return (
    <g>
      <rect x={x} y={b - 15} width="11" height="15" rx="2" style={fill(c)} />
      <rect x={x} y={b - 10} width="11" height="4" style={{ fill: "var(--bd-paper)", opacity: 0.85 }} />
      <rect x={x + 1} y={b - 16} width="9" height="2" rx="1" style={fill("bd-metal")} />
    </g>
  );
}
function Box({ x, b, w = 15, h = 24, c }: { x: number; b: number; w?: number; h?: number; c: string }) {
  return (
    <g>
      <rect x={x} y={b - h} width={w} height={h} rx="1.5" style={fill(c)} />
      <rect x={x + 2.5} y={b - h + 5} width={w - 5} height={h * 0.38} rx="1.5" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
    </g>
  );
}
function Carton({ x, b, c }: { x: number; b: number; c: string }) {
  return (
    <g>
      <rect x={x} y={b - 20} width="12" height="20" style={{ fill: "var(--bd-paper)" }} />
      <polygon points={`${x},${b - 20} ${x + 12},${b - 20} ${x + 9},${b - 25} ${x + 3},${b - 25}`} style={fill(c)} />
      <rect x={x} y={b - 12} width="12" height="6" style={fill(c)} />
    </g>
  );
}
function Jar({ x, b, c }: { x: number; b: number; c: string }) {
  return (
    <g>
      <rect x={x} y={b - 13} width="12" height="13" rx="3.5" style={{ ...fill(c), opacity: 0.95 }} />
      <rect x={x + 1} y={b - 16} width="10" height="4" rx="1" style={fill("bd-accent-1")} />
      <rect x={x + 2.5} y={b - 9} width="7" height="5" rx="1" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
    </g>
  );
}
function Loaf({ x, b }: { x: number; b: number }) {
  return (
    <g>
      <ellipse cx={x + 10} cy={b - 6} rx="10" ry="6" style={fill("bd-wood")} />
      <path d={`M${x + 5} ${b - 10} l3 4 M${x + 10} ${b - 11} l3 5 M${x + 15} ${b - 10} l2 4`} strokeWidth="1.2" strokeLinecap="round" fill="none" style={{ stroke: "var(--bd-wood-2)" }} />
    </g>
  );
}
function EggBox({ x, b }: { x: number; b: number }) {
  return (
    <g>
      <rect x={x} y={b - 8} width="18" height="8" rx="2" style={fill("bd-wood")} />
      {[0, 1, 2].map((i) => (
        <ellipse key={i} cx={x + 4 + i * 5} cy={b - 9} rx="2.4" ry="3" style={{ fill: "var(--bd-paper)" }} />
      ))}
    </g>
  );
}
function WaterPack({ x, b }: { x: number; b: number }) {
  return (
    <g>
      <rect x={x} y={b - 14} width="30" height="14" rx="2" style={{ fill: "#bcd6e6", opacity: 0.9 }} />
      <rect x={x + 3} y={b - 24} width="6" height="10" rx="2" style={{ fill: "#bcd6e6", opacity: 0.9 }} />
      <rect x={x + 12} y={b - 24} width="6" height="10" rx="2" style={{ fill: "#bcd6e6", opacity: 0.9 }} />
      <rect x={x + 21} y={b - 24} width="6" height="10" rx="2" style={{ fill: "#bcd6e6", opacity: 0.9 }} />
      <rect x={x} y={b - 9} width="30" height="4" style={fill("bd-accent-2")} />
    </g>
  );
}
function Apple({ cx, cy, c }: { cx: number; cy: number; c: string }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r="4.5" style={fill(c)} />
      <rect x={cx - 0.6} y={cy - 7} width="1.2" height="3" style={fill("bd-wood-2")} />
    </g>
  );
}

/** A supermarket aisle: ceiling lights, a hanging aisle sign, shelves of bottles, cans, boxes and bread, a chilled cabinet, an offer sign, a trolley and a checkout. */
export function SupermarketScene() {
  const boards = [96, 128, 160];
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* ceiling and lights */}
      <rect width="400" height="20" style={fill("bd-metal")} />
      {[70, 200, 330].map((x) => (
        <CeilingTube key={x} x={x} y={18} w={60} />
      ))}

      {/* the hanging aisle sign: two wires, a board and three dots for the number */}
      <rect x="150" y="20" width="1.5" height="14" style={fill("bd-metal")} />
      <rect x="198" y="20" width="1.5" height="14" style={fill("bd-metal")} />
      <rect x="138" y="34" width="72" height="20" rx="4" style={fill("bd-accent-2")} />
      <SignText x={174} y={48.5} size={12}>Gang 3</SignText>

      {/* the shelf unit */}
      <rect x="8" y="60" width="244" height="112" rx="3" style={fill("bd-wood-2")} />
      <rect x="12" y="64" width="236" height="104" rx="2" style={{ fill: "var(--bd-wall)", opacity: 0.55 }} />
      {boards.map((b) => (
        <g key={b}>
          <rect x="12" y={b} width="236" height="4" style={fill("bd-metal")} />
          {/* price tags on the board edge */}
          {Array.from({ length: 8 }, (_, i) => (
            <rect key={i} x={20 + i * 29} y={b + 1} width="9" height="2.5" rx="0.5" style={{ fill: i % 3 === 0 ? "var(--bd-accent-3)" : "var(--bd-paper)" }} />
          ))}
        </g>
      ))}

      {/* category tags on the shelf edges */}
      {[[96, "Getränke"], [128, "Milch · Brot"], [160, "Wasser · Eier"]].map(([b, label]) => (
        <g key={b as number}>
          <rect x="14" y={(b as number) + 0.5} width="46" height="8" rx="1.5" style={{ fill: "var(--bd-paper)" }} />
          <SignText x={37} y={(b as number) + 6.6} size={6} fillColour="var(--bd-wood-2)">{label as string}</SignText>
        </g>
      ))}

      {/* top shelf: bottles, then cans */}
      {Array.from({ length: 6 }, (_, i) => (
        <Bottle key={i} x={18 + i * 13} b={boards[0]} h={26 + (i % 2) * 4} c={pick(i)} />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <Can key={i} x={104 + i * 13} b={boards[0]} c={pick(i + 1)} />
      ))}
      {Array.from({ length: 3 }, (_, i) => (
        <Can key={i} x={108 + i * 13} b={boards[0] - 15} c={pick(i + 2)} />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <Box key={i} x={166 + i * 18} b={boards[0]} h={22 + (i % 2) * 4} c={pick(i + 3)} />
      ))}

      {/* middle shelf: milk cartons, jars, bread */}
      {Array.from({ length: 4 }, (_, i) => (
        <Carton key={i} x={18 + i * 14} b={boards[1]} c={i % 2 ? "bd-accent-2" : "bd-accent-1"} />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <Jar key={i} x={84 + i * 15} b={boards[1]} c={pick(i)} />
      ))}
      <Loaf x={150} b={boards[1]} />
      <Loaf x={172} b={boards[1]} />
      <Loaf x={194} b={boards[1]} />
      <Box x={218} b={boards[1]} w={22} h={22} c="bd-accent-3" />

      {/* bottom shelf: water packs, egg boxes, big boxes */}
      <WaterPack x={18} b={boards[2]} />
      <WaterPack x={52} b={boards[2]} />
      <EggBox x={90} b={boards[2]} />
      <EggBox x={90} b={boards[2] - 8} />
      <EggBox x={112} b={boards[2]} />
      {Array.from({ length: 4 }, (_, i) => (
        <Box key={i} x={140 + i * 25} b={boards[2]} w={21} h={26} c={pick(i)} />
      ))}

      {/* the chilled cabinet: frame, glass door and cartons, with its sign */}
      <rect x="258" y="50" width="52" height="11" rx="3" style={fill("bd-accent-2")} />
      <SignText x={284} y={58.5} size={7.5}>Kühlregal</SignText>
      <rect x="258" y="62" width="52" height="108" rx="3" style={fill("bd-metal")} />
      <rect x="262" y="66" width="44" height="100" rx="2" style={GLASS} />
      <rect x="262" y="66" width="44" height="100" rx="2" style={{ fill: "var(--bd-accent-2)", opacity: 0.18 }} />
      {[96, 128, 160].map((b) => (
        <rect key={b} x="262" y={b} width="44" height="2.5" style={fill("bd-metal")} />
      ))}
      {[0, 1, 2].map((i) => (
        <Carton key={`a${i}`} x={266 + i * 14} b={96} c={pick(i)} />
      ))}
      {[0, 1, 2].map((i) => (
        <Jar key={`b${i}`} x={266 + i * 14} b={128} c={pick(i + 1)} />
      ))}
      {[0, 1, 2].map((i) => (
        <Box key={`c${i}`} x={266 + i * 14} b={160} w={12} h={22} c={pick(i + 2)} />
      ))}
      <rect x="296" y="66" width="2" height="100" style={{ fill: "var(--bd-paper)", opacity: 0.6 }} />

      {/* the checkout: lamp pole with its number, counter, belt and items on it */}
      <rect x="330" y="58" width="56" height="15" rx="3" style={fill("bd-accent-1")} />
      <SignText x={358} y={69} size={9.5}>Kasse 3</SignText>
      <rect x="358" y="74" width="2.5" height="62" style={fill("bd-metal")} />
      <rect x="322" y="138" width="78" height="42" rx="4" style={fill("bd-wood")} />
      <rect x="322" y="138" width="78" height="9" rx="2" style={fill("bd-metal")} />
      <rect x="326" y="140" width="52" height="3" rx="1.5" style={{ fill: "var(--bd-wood-2)", opacity: 0.7 }} />
      <Bottle x={332} b={138} h={20} c="bd-plant" />
      <Box x={348} b={138} w={14} h={15} c="bd-accent-3" />
      <Can x={366} b={138} c="bd-accent-1" />
      <rect x="382" y="112" width="18" height="28" rx="3" style={fill("bd-accent-2")} />
      <rect x="385" y="116" width="12" height="8" rx="1.5" style={{ fill: "var(--bd-lamp-colour)", opacity: 0.9 }} />

      {/* the floor with tile lines */}
      <rect y="176" width="400" height="64" style={fill("bd-floor")} />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <rect key={i} x={i * 56 - 6} y="176" width="2" height="64" style={{ fill: "var(--bd-paper)", opacity: 0.4 }} />
      ))}
      <rect y="206" width="400" height="2" style={{ fill: "var(--bd-paper)", opacity: 0.4 }} />

      {/* an offer sign on the floor: a yellow A-frame with a price circle */}
      <polygon points="194,230 220,184 246,230" style={fill("bd-accent-3")} />
      <polygon points="202,228 220,194 238,228" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
      <SignText x={220} y={217} size={6} fillColour="var(--bd-accent-1)">Angebot</SignText>
      <SignText x={220} y={225.5} size={5.5} fillColour="var(--bd-wood-2)">0,99 €</SignText>

      {/* a trolley with shopping in it */}
      <g>
        <Loaf x={78} b={196} />
        <Bottle x={98} b={196} h={30} c="bd-accent-2" />
        <Box x={110} b={196} w={14} h={18} c="bd-accent-1" />
        <rect x="68" y="190" width="64" height="26" rx="3" style={{ fill: "var(--bd-metal)", opacity: 0.4 }} />
        <rect x="68" y="190" width="64" height="26" rx="3" fill="none" strokeWidth="2" style={{ stroke: "var(--bd-metal)" }} />
        {[78, 90, 102, 114, 124].map((x) => (
          <rect key={x} x={x} y="190" width="1" height="26" style={{ fill: "var(--bd-metal)", opacity: 0.7 }} />
        ))}
        <path d="M68 190 L56 172 L44 172" fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: "var(--bd-metal)" }} />
        <circle cx="80" cy="224" r="5" style={fill("bd-wood-2")} />
        <circle cx="120" cy="224" r="5" style={fill("bd-wood-2")} />
      </g>

      {/* apples in a crate by the till, with a label */}
      <rect x="276" y="206" width="36" height="16" rx="2" style={fill("bd-wood")} />
      <SignText x={294} y={217} size={7} fillColour="var(--bd-paper)">Äpfel</SignText>
      {[283, 292, 301].map((cx, i) => (
        <Apple key={cx} cx={cx} cy={204} c={i === 1 ? "bd-plant" : "bd-accent-1"} />
      ))}
    </g>
  );
}
