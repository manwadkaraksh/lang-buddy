import type { ReactNode } from "react";
import { fill, LAMP_LIT, Shadow, SignText } from "./scene-parts";

const AWNINGS = ["bd-accent-1", "bd-accent-2", "bd-accent-3"];

/** One stall: a striped awning, two posts and a table, with `children` standing on the table. */
function Stall({ x, w, awning, children }: { x: number; w: number; awning: string; children?: ReactNode }) {
  const stripes = Math.floor(w / 24);
  return (
    <g>
      <Shadow cx={x + w / 2} cy={173} rx={w / 2 + 6} />
      <rect x={x + 6} y="96" width="4" height="76" style={fill("bd-wood-2")} />
      <rect x={x + w - 10} y="96" width="4" height="76" style={fill("bd-wood-2")} />
      <path d={`M${x} 74 L${x + w} 74 L${x + w + 8} 98 L${x - 8} 98 Z`} style={fill(awning)} />
      {Array.from({ length: stripes }, (_, i) => (
        <path key={i} d={`M${x + 6 + i * 24} 74 L${x + 18 + i * 24} 74 L${x + 20 + i * 24} 98 L${x + 8 + i * 24} 98 Z`} style={{ fill: "var(--bd-paper)", opacity: 0.85 }} />
      ))}
      <rect x={x - 2} y="140" width={w + 4} height="8" rx="2" style={fill("bd-wood")} />
      <rect x={x - 2} y="148" width={w + 4} height="22" style={{ fill: "var(--bd-accent-2)", opacity: 0.28 }} />
      <rect x={x + 6} y="148" width="4" height="24" style={fill("bd-wood-2")} />
      <rect x={x + w - 10} y="148" width="4" height="24" style={fill("bd-wood-2")} />
      {children}
    </g>
  );
}

function Tag({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <g>
      <rect x={x - 9} y={y - 7} width="18" height="9" rx="1.5" style={fill("bd-paper")} />
      <SignText x={x} y={y} size={6} fillColour="var(--bd-wood-2)">
        {children}
      </SignText>
    </g>
  );
}

/** The flea market: a banner, buildings behind with lit windows, and a row of three stalls (a lamp, vase and clock; an armchair, frames and records; boxes of books, a clothes rail and a mirror) with price tags, under bunting on a cobbled square. */
export function FleaMarketScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-sky")} />
      {/* the sun is low in the morning and evening; at night it fades out and the moon fades in */}
      <g style={{ transform: "translate(calc(344px + var(--bd-sun-x)), calc(26px + var(--bd-sun-y)))", opacity: "var(--bd-sun-o)" }}>
        <circle r="13" style={fill("bd-sun")} />
      </g>
      <g style={{ transform: "translate(350px, 24px)", opacity: "var(--bd-moon-o)" }}>
        <circle r="10" style={{ fill: "#f4f1e4" }} />
        <circle cx="4" cy="-3" r="9" style={fill("bd-sky")} />
      </g>
      {[[40, 12], [100, 26], [180, 10], [250, 22]].map(([x, y]) => (
        <circle key={`${x}`} cx={x} cy={y} r="1.2" style={{ fill: "#fff", opacity: "calc(var(--bd-moon-o) * 0.9)" }} />
      ))}

      {/* the buildings behind the market, with windows */}
      <rect x="0" y="36" width="400" height="136" style={{ fill: "var(--bd-wall)", opacity: 0.78 }} />
      {[[8, 44], [96, 44], [184, 44], [272, 44], [356, 44]].map(([x, y]) => (
        <g key={x}>
          <rect x={x} y={y} width="26" height="20" rx="2" style={LAMP_LIT} />
          <rect x={x + 12.2} y={y} width="1.6" height="20" style={fill("bd-wood-2")} />
        </g>
      ))}
      {/* the banner and the bunting */}
      <rect x="120" y="22" width="160" height="16" rx="3" style={fill("bd-accent-1")} />
      <SignText x={200} y={34} size={11}>Flohmarkt</SignText>
      <rect x="124" y="38" width="2" height="30" style={fill("bd-metal")} />
      <rect x="274" y="38" width="2" height="30" style={fill("bd-metal")} />
      <path d="M0 62 Q100 78 200 64 T400 64" fill="none" style={{ stroke: "var(--bd-metal)", strokeWidth: 1.5 }} />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 18 + i * 32;
        const y = Math.round(66 + Math.sin(i * 0.9) * 5 + (i > 5 ? 0 : 3));
        return <path key={i} d={`M${x} ${y} L${x + 12} ${y} L${x + 6} ${y + 12} Z`} style={fill(AWNINGS[i % 3])} />;
      })}

      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {/* cobbles */}
      {[0, 1, 2].map((row) =>
        Array.from({ length: 9 }, (_, i) => (
          <rect key={`${row}-${i}`} x={10 + i * 44 + (row % 2) * 20} y={184 + row * 17} width="30" height="9" rx="3" style={{ fill: "var(--bd-metal)", opacity: 0.22 }} />
        )),
      )}

      {/* stall 1: a lamp, a vase and a clock */}
      <Stall x={14} w={112} awning="bd-accent-1">
        <path d="M34 112 L56 112 L50 130 L40 130 Z" style={fill("bd-accent-3")} />
        <rect x="43" y="130" width="4" height="10" style={fill("bd-metal")} />
        <path d="M82 140 Q72 128 80 116 L92 116 Q100 128 90 140 Z" style={fill("bd-accent-2")} />
        <rect x="81" y="110" width="12" height="8" rx="2" style={fill("bd-accent-2")} />
        <circle cx="108" cy="126" r="9" style={fill("bd-paper")} />
        <circle cx="108" cy="126" r="9" fill="none" strokeWidth="2" style={{ stroke: "var(--bd-wood-2)" }} />
        <path d="M108 126 L108 120 M108 126 L112 128" strokeWidth="1.4" strokeLinecap="round" style={{ stroke: "var(--bd-wood-2)" }} />
        <Tag x={46} y={146}>5 €</Tag>
        <Tag x={86} y={146}>8 €</Tag>
      </Stall>

      {/* stall 2: an armchair, frames and a crate of records */}
      <Stall x={146} w={112} awning="bd-accent-2">
        <rect x="160" y="118" width="38" height="22" rx="5" style={fill("bd-accent-1")} />
        <rect x="156" y="110" width="9" height="30" rx="4" style={fill("bd-accent-1")} />
        <rect x="193" y="110" width="9" height="30" rx="4" style={fill("bd-accent-1")} />
        <rect x="212" y="116" width="18" height="24" rx="2" style={fill("bd-wood-2")} />
        <rect x="215" y="119" width="12" height="18" style={fill("bd-paper")} />
        <rect x="236" y="124" width="18" height="16" rx="2" style={fill("bd-wood-2")} />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} cx={241 + i * 4} cy={122} r="6" style={{ fill: i % 2 ? "var(--bd-metal)" : "#2e3238" }} />
        ))}
        <Tag x={176} y={146}>20 €</Tag>
        <Tag x={244} y={146}>3 €</Tag>
      </Stall>

      {/* stall 3: boxes of books, a clothes rail and a mirror */}
      <Stall x={278} w={108} awning="bd-accent-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={288 + i * 9} y={i % 2 ? 122 : 118} width="6" height={i % 2 ? 18 : 22} rx="1" style={fill(AWNINGS[i % 3])} />
        ))}
        <rect x="334" y="104" width="2" height="36" style={fill("bd-metal")} />
        <rect x="334" y="104" width="34" height="2" style={fill("bd-metal")} />
        {[0, 1, 2].map((i) => (
          <path key={i} d={`M${338 + i * 11} 106 L${344 + i * 11} 106 L${345 + i * 11} 130 L${337 + i * 11} 130 Z`} style={fill(AWNINGS[(i + 1) % 3])} />
        ))}
        <ellipse cx="360" cy="124" rx="9" ry="14" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
        <ellipse cx="360" cy="124" rx="9" ry="14" fill="none" strokeWidth="2.5" style={{ stroke: "var(--bd-wood-2)" }} />
        <Tag x={298} y={146}>1 €</Tag>
      </Stall>
    </g>
  );
}
