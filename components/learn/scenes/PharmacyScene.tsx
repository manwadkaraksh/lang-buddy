const fill = (token: string) => ({ fill: `var(--${token})` });
const LAMP_LIT = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" };
const COLOURS = ["bd-accent-1", "bd-accent-2", "bd-accent-3", "bd-plant"];
const pick = (i: number) => COLOURS[i % COLOURS.length];
const TEXT = { fontFamily: "var(--font-sans), sans-serif", fontWeight: 800 } as const;

/** A medicine box on a shelf: a white box with a coloured band and a little label. */
function MedBox({ x, b, w = 14, h = 20, c }: { x: number; b: number; w?: number; h?: number; c: string }) {
  return (
    <g>
      <rect x={x} y={b - h} width={w} height={h} rx="1.5" style={{ fill: "var(--bd-paper)" }} />
      <rect x={x} y={b - h + 4} width={w} height="5" style={fill(c)} />
      <rect x={x + 2} y={b - 7} width={w - 4} height="2" rx="1" style={{ fill: "var(--bd-metal)", opacity: 0.6 }} />
    </g>
  );
}
function BrownBottle({ x, b, h = 22 }: { x: number; b: number; h?: number }) {
  return (
    <g>
      <rect x={x} y={b - h + 6} width="11" height={h - 6} rx="2.5" style={fill("bd-wood-2")} />
      <rect x={x + 3} y={b - h} width="5" height="7" style={fill("bd-wood-2")} />
      <rect x={x + 2.5} y={b - h - 2} width="6" height="3" rx="1" style={{ fill: "var(--bd-paper)" }} />
      <rect x={x + 1.5} y={b - h * 0.55} width="8" height="7" rx="1" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
    </g>
  );
}
function Tube({ x, b, c }: { x: number; b: number; c: string }) {
  return (
    <g>
      <rect x={x} y={b - 22} width="8" height="22" rx="1.5" style={fill(c)} />
      <rect x={x + 1} y={b - 25} width="6" height="4" rx="1" style={{ fill: "var(--bd-paper)" }} />
    </g>
  );
}

/** A German Apotheke: the green cross, the old drawer cabinet, shelves of medicine, a counter with a till, a card reader, sweets and the free health magazine. */
export function PharmacyScene() {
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

      {/* the hanging sign: a green cross and the word */}
      <rect x="150" y="18" width="1.5" height="12" style={fill("bd-metal")} />
      <rect x="248" y="18" width="1.5" height="12" style={fill("bd-metal")} />
      <rect x="136" y="30" width="128" height="22" rx="5" style={fill("bd-plant")} />
      <rect x="146" y="34" width="14" height="14" rx="2" style={{ fill: "var(--bd-paper)" }} />
      <rect x="151.5" y="35.5" width="3" height="11" style={fill("bd-plant")} />
      <rect x="147.5" y="39.5" width="11" height="3" style={fill("bd-plant")} />
      <text x="214" y="46" textAnchor="middle" fontSize="13" style={{ ...TEXT, fill: "var(--bd-paper)" }}>Apotheke</text>

      {/* the old drawer cabinet on the left */}
      <rect x="8" y="58" width="146" height="116" rx="3" style={fill("bd-wood-2")} />
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 7 }, (_, col) => (
          <g key={`${row}-${col}`}>
            <rect x={12 + col * 20.4} y={62 + row * 22.2} width="18.6" height="20" rx="1.5" style={fill("bd-wood")} />
            <rect x={15 + col * 20.4} y={65 + row * 22.2} width="12.6" height="5" rx="1" style={{ fill: "var(--bd-paper)", opacity: 0.85 }} />
            <circle cx={21.3 + col * 20.4} cy={76 + row * 22.2} r="1.6" style={fill("bd-metal")} />
          </g>
        )),
      )}

      {/* shelves of boxes, bottles and tubes */}
      <rect x="162" y="58" width="108" height="92" rx="3" style={fill("bd-wood-2")} />
      <rect x="166" y="62" width="100" height="84" rx="2" style={{ fill: "var(--bd-wall)", opacity: 0.55 }} />
      {[88, 118, 148].map((b) => (
        <rect key={b} x="166" y={b} width="100" height="3.5" style={fill("bd-metal")} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <MedBox key={i} x={170 + i * 16} b={88} h={20 + (i % 2) * 3} c={pick(i)} />
      ))}
      {Array.from({ length: 4 }, (_, i) => (
        <BrownBottle key={i} x={172 + i * 14} b={118} h={20 + (i % 3) * 2} />
      ))}
      {Array.from({ length: 3 }, (_, i) => (
        <Tube key={i} x={232 + i * 11} b={118} c={pick(i + 1)} />
      ))}
      {Array.from({ length: 6 }, (_, i) => (
        <MedBox key={`c${i}`} x={170 + i * 16} b={148} h={22} c={pick(i + 2)} />
      ))}

      {/* the on-duty sign and a plant on the right wall */}
      <rect x="284" y="60" width="52" height="30" rx="3" style={{ fill: "var(--bd-paper)" }} />
      <rect x="284" y="60" width="52" height="8" rx="3" style={fill("bd-accent-1")} />
      <text x="310" y="67" textAnchor="middle" fontSize="6.5" style={{ ...TEXT, fill: "var(--bd-paper)" }}>Notdienst</text>
      <rect x="290" y="74" width="40" height="2" rx="1" style={{ fill: "var(--bd-metal)", opacity: 0.6 }} />
      <rect x="290" y="80" width="30" height="2" rx="1" style={{ fill: "var(--bd-metal)", opacity: 0.6 }} />
      <rect x="352" y="104" width="22" height="22" rx="3" style={fill("bd-wood")} />
      {[[356, 78], [362, 70], [370, 80], [364, 88]].map(([x, y]) => (
        <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="9" ry="14" style={{ fill: "var(--bd-plant)", opacity: 0.9 }} />
      ))}
      <rect x="360" y="90" width="3" height="16" style={fill("bd-wood-2")} />

      {/* the counter, with a till, a card reader, a jar of sweets and the health magazine */}
      <rect x="150" y="150" width="250" height="40" rx="3" style={fill("bd-wood")} />
      <rect x="150" y="150" width="250" height="8" style={fill("bd-wood-2")} />
      <rect x="168" y="132" width="34" height="18" rx="3" style={fill("bd-metal")} />
      <rect x="172" y="135" width="26" height="9" rx="1.5" style={{ fill: "var(--bd-lamp-colour)", opacity: 0.9 }} />
      <rect x="208" y="140" width="14" height="10" rx="2" style={fill("bd-metal")} />
      <rect x="211" y="142" width="8" height="3" rx="1" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
      <rect x="296" y="134" width="14" height="16" rx="3" style={{ fill: "#dfe9ef", opacity: 0.8 }} />
      <rect x="295" y="130" width="16" height="5" rx="2" style={fill("bd-accent-1")} />
      <circle cx="301" cy="145" r="2" style={fill("bd-accent-3")} />
      <circle cx="305" cy="147" r="2" style={fill("bd-plant")} />
      {/* the free magazine and a box of tissues */}
      <rect x="326" y="140" width="22" height="10" rx="1.5" style={fill("bd-accent-2")} />
      <rect x="330" y="143" width="14" height="2" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
      <rect x="354" y="142" width="22" height="8" rx="2" style={{ fill: "var(--bd-paper)" }} />
      <rect x="360" y="138" width="10" height="5" rx="2" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />

      {/* the tiled floor */}
      <rect y="190" width="400" height="50" style={fill("bd-floor")} />
      {Array.from({ length: 9 }, (_, i) => (
        <rect key={i} x={i * 50 - 10} y="190" width="2" height="50" style={{ fill: "var(--bd-paper)", opacity: 0.4 }} />
      ))}
      <rect y="214" width="400" height="2" style={{ fill: "var(--bd-paper)", opacity: 0.4 }} />
    </g>
  );
}
