import { Glow } from "./scene-parts";
const fill = (token: string) => ({ fill: `var(--${token})` });
const LAMP_LIT = { fill: "var(--bd-lamp-colour)", opacity: "calc(0.55 + var(--bd-lamp-o) * 0.45)" };
const GLASS = { fill: "#dfe9ef", opacity: 0.55 };
const TEXT = { fontFamily: "var(--font-sans), sans-serif", fontWeight: 800 } as const;

/** Inside a taxi, from the back seat: the dashboard with a steering wheel and a fare meter, a taxi ahead with its lit roof sign, the door panels and the mirror. */
export function TaxiScene() {
  return (
    <g>
      {/* the view through the windscreen */}
      <rect width="400" height="240" style={fill("bd-sky")} />
      <g style={{ transform: "translate(calc(340px + var(--bd-sun-x)), calc(54px + var(--bd-sun-y)))", opacity: "var(--bd-sun-o)" }}>
        <circle r="10" style={fill("bd-sun")} />
      </g>
      <g style={{ transform: "translate(344px, 50px)", opacity: "var(--bd-moon-o)" }}>
        <circle r="8" style={{ fill: "#f4f1e4" }} />
        <circle cx="4" cy="-3" r="7" style={fill("bd-sky")} />
      </g>
      {/* buildings along the road */}
      <rect x="70" y="86" width="44" height="52" style={fill("bd-accent-2")} />
      <rect x="118" y="64" width="38" height="74" style={fill("bd-accent-1")} />
      <rect x="296" y="76" width="44" height="62" style={fill("bd-accent-3")} />
      <rect x="150" y="92" width="34" height="46" style={fill("bd-accent-2")} />
      {[[78, 94], [96, 94], [78, 116], [96, 116], [126, 72], [142, 72], [126, 96], [142, 96], [304, 84], [322, 84], [304, 108], [322, 108]].map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="10" height="12" rx="1.5" style={LAMP_LIT} />
      ))}
      {/* the road with a lane marking, and a taxi ahead */}
      <polygon points="60,138 340,138 400,172 0,172" style={{ fill: "var(--bd-metal)", opacity: 0.65 }} />
      <rect x="196" y="144" width="6" height="8" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
      <rect x="194" y="158" width="10" height="9" style={{ fill: "var(--bd-paper)", opacity: 0.8 }} />
      <rect x="222" y="112" width="70" height="32" rx="6" style={fill("bd-accent-3")} />
      <rect x="232" y="118" width="50" height="14" rx="3" style={GLASS} />
      <rect x="226" y="132" width="8" height="5" rx="1.5" style={{ fill: "#e85b4a" }} />
      <rect x="280" y="132" width="8" height="5" rx="1.5" style={{ fill: "#e85b4a" }} />
      <rect x="244" y="102" width="26" height="11" rx="3" style={LAMP_LIT} />
      <text x="257" y="110.5" textAnchor="middle" fontSize="8" style={{ ...TEXT, fill: "var(--bd-wood-2)" }}>TAXI</text>

      {/* the roof lining and the pillars */}
      <rect width="400" height="22" style={fill("bd-wall")} />
      <polygon points="0,0 50,0 74,142 0,142" style={fill("bd-wall")} />
      <polygon points="400,0 350,0 326,142 400,142" style={fill("bd-wall")} />
      {/* the dome light in the roof lining: a bulb that glows at night */}
      <Glow cx={290} cy={26} r={46} strength={0.5} />
      <ellipse cx="290" cy="14" rx="16" ry="6" style={fill("bd-metal")} />
      <ellipse cx="290" cy="15" rx="10" ry="3.6" style={LAMP_LIT} />
      {/* the rear-view mirror, a sun visor and an air freshener */}
      <rect x="182" y="22" width="40" height="14" rx="5" style={fill("bd-metal")} />
      <rect x="199" y="17" width="5" height="7" style={fill("bd-metal")} />
      <rect x="84" y="22" width="56" height="12" rx="3" style={fill("bd-wood-2")} />
      <rect x="231" y="36" width="1.5" height="12" style={fill("bd-metal")} />
      <polygon points="231.7,46 225,64 238.5,64" style={fill("bd-plant")} />

      {/* the dashboard: a vent, the meter and a glove box */}
      <path d="M0 142 Q200 128 400 142 L400 196 L0 196 Z" style={fill("bd-metal")} />
      <rect x="276" y="152" width="26" height="4" rx="2" style={{ fill: "var(--bd-wall)", opacity: 0.5 }} />
      <rect x="276" y="160" width="26" height="4" rx="2" style={{ fill: "var(--bd-wall)", opacity: 0.5 }} />
      <rect x="318" y="152" width="48" height="34" rx="4" style={{ fill: "var(--bd-wood-2)", opacity: 0.7 }} />
      <rect x="338" y="168" width="8" height="3" rx="1.5" style={fill("bd-metal")} />
      {/* the fare meter */}
      <rect x="196" y="124" width="62" height="32" rx="5" style={fill("bd-wood-2")} />
      <rect x="201" y="129" width="52" height="16" rx="3" style={LAMP_LIT} />
      <text x="227" y="141" textAnchor="middle" fontSize="11" style={{ ...TEXT, fill: "var(--bd-wood-2)" }}>62,50 €</text>
      <circle cx="206" cy="151" r="2.5" style={fill("bd-accent-1")} />
      <circle cx="216" cy="151" r="2.5" style={fill("bd-accent-3")} />
      {/* the steering wheel, on the driver's side */}
      <circle cx="122" cy="176" r="30" fill="none" strokeWidth="7" style={{ stroke: "var(--bd-wood-2)" }} />
      <circle cx="122" cy="176" r="9" style={fill("bd-wood-2")} />
      <rect x="92" y="173" width="60" height="6" rx="3" style={fill("bd-wood-2")} />
      <rect x="119" y="176" width="6" height="30" rx="3" style={fill("bd-wood-2")} />

      {/* the floor, the centre console and the door panels */}
      <rect y="196" width="400" height="44" style={fill("bd-floor")} />
      <rect x="186" y="196" width="28" height="44" rx="6" style={{ fill: "var(--bd-wood-2)", opacity: 0.8 }} />
      <rect x="196" y="208" width="8" height="18" rx="3" style={fill("bd-metal")} />
      <circle cx="200" cy="206" r="6" style={fill("bd-accent-1")} />
      <rect x="0" y="150" width="46" height="90" rx="6" style={fill("bd-wood-2")} />
      <rect x="0" y="150" width="46" height="8" style={fill("bd-metal")} />
      <rect x="8" y="188" width="32" height="12" rx="6" style={fill("bd-wood")} />
      <rect x="354" y="150" width="46" height="90" rx="6" style={fill("bd-wood-2")} />
      <rect x="354" y="150" width="46" height="8" style={fill("bd-metal")} />
      <rect x="360" y="188" width="32" height="12" rx="6" style={fill("bd-wood")} />
    </g>
  );
}
