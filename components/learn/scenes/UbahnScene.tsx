const fill = (token: string) => ({ fill: `var(--${token})` });
const LAMP_LIT = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.6 + var(--bd-lamp-o) * 0.4)" };

/** An U-Bahn platform: tiled wall, a station sign, ceiling lights, a bench, the platform edge and a yellow train waiting with its doors. */
export function UbahnScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      {/* tiles on the back wall */}
      {Array.from({ length: 5 }, (_, row) =>
        Array.from({ length: 14 }, (_, col) => (
          <rect key={`${row}-${col}`} x={col * 30 - (row % 2) * 15} y={row * 14 + 24} width="28" height="12" rx="1.5" style={{ fill: "var(--bd-paper)", opacity: 0.35 }} />
        )),
      )}
      {/* ceiling and lights */}
      <rect width="400" height="22" style={fill("bd-metal")} />
      {[60, 200, 340].map((x) => (
        <g key={x}>
          <rect x={x - 28} y="22" width="56" height="7" rx="3" style={LAMP_LIT} />
          <rect x={x - 40} y="26" width="80" height="40" rx="20" style={{ fill: "var(--bd-lamp-colour)", opacity: "calc(var(--bd-lamp-o) * 0.22)" }} />
        </g>
      ))}

      {/* the station sign */}
      <rect x="150" y="38" width="100" height="26" rx="4" style={fill("bd-accent-2")} />
      <rect x="158" y="46" width="22" height="10" rx="2" style={{ fill: "var(--bd-paper)" }} />
      <rect x="188" y="47" width="54" height="3" rx="1.5" style={{ fill: "var(--bd-paper)", opacity: 0.9 }} />
      <rect x="188" y="54" width="38" height="3" rx="1.5" style={{ fill: "var(--bd-paper)", opacity: 0.7 }} />

      {/* the train: yellow body, windows and two doors */}
      <rect x="0" y="86" width="400" height="76" rx="6" style={fill("bd-accent-3")} />
      <rect x="0" y="146" width="400" height="6" style={{ fill: "var(--bd-wood-2)", opacity: 0.6 }} />
      {[18, 118, 222, 318].map((x) => (
        <rect key={x} x={x} y="94" width="64" height="30" rx="4" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      ))}
      {[92, 292].map((x) => (
        <g key={x}>
          <rect x={x} y="92" width="22" height="56" rx="3" style={fill("bd-wood-2")} />
          <rect x={x + 4} y="98" width="14" height="44" rx="2" style={{ fill: "#dfe9ef", opacity: 0.8 }} />
          <rect x={x + 10.5} y="98" width="1" height="44" style={fill("bd-wood-2")} />
        </g>
      ))}

      {/* the platform, the warning line and a bench */}
      <rect y="162" width="400" height="78" style={fill("bd-floor")} />
      <rect y="168" width="400" height="5" style={fill("bd-accent-3")} />
      <rect x="232" y="190" width="88" height="8" rx="2" style={fill("bd-wood")} />
      <rect x="238" y="198" width="5" height="16" style={fill("bd-wood-2")} />
      <rect x="309" y="198" width="5" height="16" style={fill("bd-wood-2")} />
    </g>
  );
}
