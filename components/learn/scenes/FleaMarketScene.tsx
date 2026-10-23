import type { ReactNode } from "react";

const fill = (token: string) => ({ fill: `var(--${token})` });
const AWNINGS = ["bd-accent-1", "bd-accent-2", "bd-accent-3"];

/** One stall: a striped awning, two posts and a table, with `children` standing on the table. */
function Stall({ x, w, awning, children }: { x: number; w: number; awning: string; children?: ReactNode }) {
  const stripes = Math.floor(w / 24);
  return (
    <g>
      <rect x={x + 6} y="96" width="4" height="76" style={fill("bd-wood-2")} />
      <rect x={x + w - 10} y="96" width="4" height="76" style={fill("bd-wood-2")} />
      <path d={`M${x} 74 L${x + w} 74 L${x + w + 8} 98 L${x - 8} 98 Z`} style={fill(awning)} />
      {Array.from({ length: stripes }, (_, i) => (
        <path key={i} d={`M${x + 6 + i * 24} 74 L${x + 18 + i * 24} 74 L${x + 20 + i * 24} 98 L${x + 8 + i * 24} 98 Z`} style={{ fill: "var(--bd-paper)", opacity: 0.85 }} />
      ))}
      <rect x={x - 2} y="140" width={w + 4} height="8" rx="2" style={fill("bd-wood")} />
      <rect x={x + 6} y="148" width="4" height="24" style={fill("bd-wood-2")} />
      <rect x={x + w - 10} y="148" width="4" height="24" style={fill("bd-wood-2")} />
      {children}
    </g>
  );
}

/** The flea market: a row of three stalls (lamp and vase, an armchair and frames, boxes of books) under bunting, on a cobbled square. */
export function FleaMarketScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-sky")} />
      {/* the sun is low in the morning and evening; at night it fades out and the moon fades in */}
      <g style={{ transform: "translate(calc(344px + var(--bd-sun-x)), calc(30px + var(--bd-sun-y)))", opacity: "var(--bd-sun-o)" }}>
        <circle r="13" style={fill("bd-sun")} />
      </g>
      <g style={{ transform: "translate(350px, 28px)", opacity: "var(--bd-moon-o)" }}>
        <circle r="10" style={{ fill: "#f4f1e4" }} />
        <circle cx="4" cy="-3" r="9" style={fill("bd-sky")} />
      </g>

      {/* the buildings behind the market */}
      <rect x="0" y="40" width="400" height="132" style={{ fill: "var(--bd-wall)", opacity: 0.7 }} />
      {/* bunting along the top */}
      <path d="M0 52 Q100 72 200 54 T400 56" fill="none" style={{ stroke: "var(--bd-metal)", strokeWidth: 1.5 }} />
      {Array.from({ length: 12 }, (_, i) => {
        const x = 18 + i * 32;
        const y = Math.round(56 + Math.sin(i * 0.9) * 6 + (i > 5 ? 0 : 4));
        return <path key={i} d={`M${x} ${y} L${x + 12} ${y} L${x + 6} ${y + 14} Z`} style={fill(AWNINGS[i % 3])} />;
      })}

      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      {/* cobbles */}
      {[0, 1, 2].map((row) =>
        Array.from({ length: 9 }, (_, i) => (
          <rect key={`${row}-${i}`} x={10 + i * 44 + (row % 2) * 20} y={184 + row * 17} width="30" height="9" rx="3" style={{ fill: "var(--bd-metal)", opacity: 0.22 }} />
        )),
      )}

      {/* stall 1: a lamp and a vase */}
      <Stall x={14} w={112} awning="bd-accent-1">
        <path d="M34 112 L56 112 L50 130 L40 130 Z" style={fill("bd-accent-3")} />
        <rect x="43" y="130" width="4" height="10" style={fill("bd-metal")} />
        <path d="M82 140 Q72 128 80 116 L92 116 Q100 128 90 140 Z" style={fill("bd-accent-2")} />
        <rect x="81" y="110" width="12" height="8" rx="2" style={fill("bd-accent-2")} />
      </Stall>

      {/* stall 2: an armchair and a picture frame */}
      <Stall x={146} w={112} awning="bd-accent-2">
        <rect x="170" y="116" width="40" height="24" rx="5" style={fill("bd-accent-1")} />
        <rect x="166" y="108" width="10" height="32" rx="4" style={fill("bd-accent-1")} />
        <rect x="204" y="108" width="10" height="32" rx="4" style={fill("bd-accent-1")} />
        <rect x="224" y="112" width="20" height="26" rx="2" style={fill("bd-wood-2")} />
        <rect x="228" y="116" width="12" height="18" style={fill("bd-paper")} />
      </Stall>

      {/* stall 3: boxes of books */}
      <Stall x={278} w={108} awning="bd-accent-3">
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={296 + i * 10} y={i % 2 ? 122 : 118} width="7" height={i % 2 ? 18 : 22} rx="1" style={fill(AWNINGS[i % 3])} />
        ))}
        <rect x="350" y="124" width="22" height="16" rx="2" style={fill("bd-wood-2")} />
      </Stall>
    </g>
  );
}
