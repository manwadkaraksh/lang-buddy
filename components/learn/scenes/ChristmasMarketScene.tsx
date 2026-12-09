import { fill, Glow, LAMP_LIT, Shadow, SignText } from "./scene-parts";

/** A wooden market stall with a snowy pitched roof, a sign on the front and goods on the counter. */
function Stall({ x, w = 110, sign, tone = "bd-accent-1", goods = "bd-accent-3" }: { x: number; w?: number; sign: string; tone?: string; goods?: string }) {
  return (
    <g>
      <Shadow cx={x + w / 2} cy={176} rx={w / 2 + 6} />
      <rect x={x} y="96" width={w} height="80" style={fill("bd-wood")} />
      {Array.from({ length: Math.floor(w / 10) }, (_, i) => (
        <rect key={i} x={x + i * 10 + 9} y="96" width="1.2" height="80" style={{ fill: "#000", opacity: 0.08 }} />
      ))}
      <rect x={x + 8} y="110" width={w - 16} height="34" style={{ fill: "#000", opacity: 0.35 }} />
      <Glow cx={x + w / 2} cy={124} r={w * 0.6} strength={0.5} />
      {/* the counter with mugs or gifts */}
      <rect x={x + 4} y="142" width={w - 8} height="7" rx="2" style={fill("bd-wood-2")} />
      {Array.from({ length: 5 }, (_, i) => (
        <rect key={i} x={x + 14 + i * ((w - 36) / 4)} y="133" width="8" height="9" rx="2" style={fill(goods)} />
      ))}
      {/* the pitched roof with snow */}
      <path d={`M${x - 10} 98 L${x + w / 2} 62 L${x + w + 10} 98 Z`} style={fill(tone)} />
      <path d={`M${x - 10} 98 L${x + w / 2} 62 L${x + w + 10} 98 L${x + w + 4} 94 Q${x + w / 2} 72 ${x - 4} 94 Z`} style={{ fill: "#fff", opacity: 0.85 }} />
      <rect x={x + w / 2 - 34} y="99" width="68" height="13" rx="3" style={fill("bd-wood-2")} />
      <SignText x={x + w / 2} y={109} size={9}>{sign}</SignText>
    </g>
  );
}

/** A Christmas market (Weihnachtsmarkt) on a winter evening: old houses with lit windows, string lights, a Glühwein stall and a gift stall with snowy roofs, a decorated tree, stars and snow on the cobbles. Outdoors. */
export function ChristmasMarketScene() {
  const bulbs = Array.from({ length: 17 }, (_, i) => i * 25);
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-sky")} />
      {[[30, 20], [120, 12], [200, 26], [280, 14], [360, 30]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" style={{ fill: "#fff", opacity: "calc(var(--bd-moon-o) * 0.9)" }} />
      ))}
      {/* old houses with gables and lit windows behind the market */}
      {[[0, 52, 70], [70, 40, 60], [130, 58, 70], [200, 44, 64], [264, 54, 70], [334, 42, 66]].map(([x, y, w]) => (
        <g key={x}>
          <path d={`M${x} ${y + 14} L${x + w / 2} ${y} L${x + w} ${y + 14} L${x + w} 150 L${x} 150 Z`} style={{ fill: "var(--bd-wall)" }} />
          <path d={`M${x} ${y + 14} L${x + w / 2} ${y} L${x + w} ${y + 14} L${x + w} 150 L${x} 150 Z`} style={{ fill: "#000", opacity: (x / 10) % 2 ? 0.08 : 0.16 }} />
          {[0, 1].map((r) =>
            [0, 1].map((c) => <rect key={`${r}${c}`} x={x + 12 + c * (w / 2 - 4)} y={y + 24 + r * 26} width="12" height="14" rx="1" style={LAMP_LIT} />),
          )}
        </g>
      ))}
      {/* the cobbles with a little snow */}
      <rect y="150" width="400" height="90" style={fill("bd-floor")} />
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 20 }, (_, col) => (
          <rect key={`${row}-${col}`} x={col * 22 - (row % 2) * 11} y={178 + row * 13} width="19" height="10" rx="3" style={{ fill: "#000", opacity: 0.06 }} />
        )),
      )}
      <path d="M0 176 Q100 170 200 176 T400 174 L400 180 L0 180 Z" style={{ fill: "#fff", opacity: 0.55 }} />

      {/* the decorated tree */}
      <rect x="196" y="140" width="8" height="36" style={fill("bd-wood-2")} />
      <path d="M200 50 L236 108 L222 108 L246 146 L154 146 L178 108 L164 108 Z" style={fill("bd-plant")} />
      <path d="M200 40 L203 47 L210 47 L204.6 51.4 L206.6 58 L200 54 L193.4 58 L195.4 51.4 L190 47 L197 47 Z" style={fill("bd-accent-3")} />
      {[[190, 86], [212, 96], [184, 126], [206, 120], [226, 136], [174, 140]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="3" style={LAMP_LIT} />
      ))}

      <Stall x={18} sign="Glühwein" tone="bd-accent-1" goods="bd-accent-1" />
      <Stall x={272} sign="Geschenke" tone="bd-accent-2" goods="bd-accent-3" />

      {/* string lights across the square */}
      <path d="M0 30 Q100 58 200 34 T400 30" strokeWidth="1" fill="none" style={{ stroke: "var(--bd-metal)" }} />
      {bulbs.map((x) => {
        const t = (x % 200) / 200;
        const y = 30 + Math.sin(t * Math.PI) * (x < 200 ? 22 : 12) + (x < 200 ? -t * 4 : 4 * t - 4);
        return (
          <g key={x}>
            <Glow cx={x} cy={y + 3} r={10} strength={0.7} />
            <circle cx={x} cy={y + 3} r="2.4" style={LAMP_LIT} />
          </g>
        );
      })}
    </g>
  );
}
