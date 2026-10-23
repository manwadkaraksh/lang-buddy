import { SceneWindow } from "./SceneWindow";
import { Boards, fill, Frame, Glow, LAMP_LIT, PendantLamp, Plant, Shadow, SignText } from "./scene-parts";

function Table({ x }: { x: number }) {
  return (
    <g>
      <Shadow cx={x} cy={176} rx={26} />
      <ellipse cx={x} cy="150" rx="32" ry="8" style={fill("bd-wood")} />
      <ellipse cx={x} cy="148" rx="30" ry="6" style={{ fill: "var(--bd-paper)", opacity: 0.18 }} />
      <rect x={x - 3} y="150" width="6" height="24" style={fill("bd-wood-2")} />
      <ellipse cx={x} cy="174" rx="14" ry="3" style={fill("bd-wood-2")} />
      {/* two cups on saucers, a menu card and a small vase */}
      {[-17, 8].map((dx) => (
        <g key={dx}>
          <ellipse cx={x + dx + 5} cy="149" rx="8" ry="2" style={fill("bd-paper")} />
          <rect x={x + dx} y="139" width="10" height="10" rx="3" style={{ fill: "#ffffff" }} />
          <rect x={x + dx + 1} y="140" width="8" height="2.5" rx="1" style={{ fill: "var(--bd-wood-2)", opacity: 0.8 }} />
        </g>
      ))}
      <rect x={x - 3} y="138" width="7" height="11" style={fill("bd-accent-3")} />
      <rect x={x + 22} y="140" width="5" height="9" rx="2" style={fill("bd-accent-2")} />
      <rect x={x + 23.5} y="132" width="1.4" height="9" style={fill("bd-plant")} />
      <circle cx={x + 24.2} cy="131" r="2.6" style={fill("bd-accent-1")} />
    </g>
  );
}

function Chair({ x, flip = false }: { x: number; flip?: boolean }) {
  const dir = flip ? -1 : 1;
  return (
    <g>
      <rect x={x} y="140" width="22" height="4" rx="2" style={fill("bd-wood-2")} />
      <rect x={x + (flip ? 18 : 0)} y="122" width="4" height="22" style={fill("bd-wood-2")} />
      <rect x={x + 2 * dir + (flip ? 18 : 0)} y="124" width="4" height="12" rx="1" style={fill("bd-wood")} />
      <rect x={x + 2} y="144" width="3" height="28" style={fill("bd-wood-2")} />
      <rect x={x + 17} y="144" width="3" height="28" style={fill("bd-wood-2")} />
    </g>
  );
}

/** A café: a window and a lit sign, a chalkboard menu with prices, framed pictures, a shelf of mugs and beans, a counter with an espresso machine, a grinder, a cake under a glass dome, two tables with chairs, pendant lamps and a plant. */
export function CafeScene() {
  return (
    <g>
      <rect width="400" height="240" style={fill("bd-wall")} />
      <rect y="110" width="400" height="62" style={{ fill: "var(--bd-wood-2)", opacity: 0.16 }} />
      <rect y="172" width="400" height="68" style={fill("bd-floor")} />
      <Boards />

      <SceneWindow x={24} y={40} w={78} h={70} />
      {/* the café sign, lit, on the wall by the window */}
      <rect x="110" y="30" width="58" height="22" rx="6" style={fill("bd-wood-2")} />
      <rect x="114" y="34" width="50" height="14" rx="4" style={LAMP_LIT} />
      <Glow cx={139} cy={41} r={42} strength={0.5} />
      <SignText x={139} y={45} size={11} fillColour="var(--bd-wood-2)">Café</SignText>

      {/* a chalkboard menu with prices */}
      <rect x="116" y="60" width="62" height="62" rx="4" style={fill("bd-wood")} />
      <rect x="121" y="65" width="52" height="52" rx="2" style={{ fill: "#3a4a44" }} />
      <SignText x={147} y={76} size={8} fillColour="#e9efe9">Heute</SignText>
      <SignText x={124} y={89} size={6.5} fillColour="#e9efe9" anchor="start">Kaffee</SignText>
      <SignText x={170} y={89} size={6.5} fillColour="#e9efe9" anchor="end">3,20</SignText>
      <SignText x={124} y={100} size={6.5} fillColour="#e9efe9" anchor="start">Kuchen</SignText>
      <SignText x={170} y={100} size={6.5} fillColour="#e9efe9" anchor="end">4,00</SignText>
      <SignText x={124} y={111} size={6.5} fillColour="#e9efe9" anchor="start">Tee</SignText>
      <SignText x={170} y={111} size={6.5} fillColour="#e9efe9" anchor="end">2,80</SignText>

      {/* framed pictures and a shelf of mugs and beans above the counter */}
      <Frame x={190} y={40} w={26} h={32} tone="bd-plant" />
      <rect x="224" y="68" width="92" height="5" rx="2" style={fill("bd-wood-2")} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x={230 + i * 12} y="58" width="9" height="10" rx="2.5" style={{ fill: "#fff" }} />
          <rect x={230 + i * 12} y="60" width="9" height="2.4" style={fill(["bd-accent-1", "bd-accent-2", "bd-accent-3", "bd-plant"][i])} />
        </g>
      ))}
      <rect x="282" y="52" width="16" height="16" rx="3" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      <rect x="282" y="52" width="16" height="5" rx="2" style={fill("bd-wood-2")} />
      <rect x="284" y="60" width="12" height="7" style={{ fill: "var(--bd-wood-2)", opacity: 0.8 }} />
      <rect x="302" y="52" width="16" height="16" rx="3" style={{ fill: "#dfe9ef", opacity: 0.85 }} />
      <rect x="302" y="52" width="16" height="5" rx="2" style={fill("bd-accent-1")} />
      <rect x="304" y="60" width="12" height="7" style={{ fill: "var(--bd-wood)", opacity: 0.9 }} />

      {/* the counter: espresso machine, grinder, a cake under a dome and a till */}
      <rect x="226" y="134" width="174" height="38" rx="3" style={fill("bd-wood")} />
      <rect x="226" y="130" width="174" height="7" rx="2" style={fill("bd-wood-2")} />
      <rect x="318" y="96" width="60" height="34" rx="4" style={fill("bd-metal")} />
      <rect x="324" y="102" width="14" height="10" rx="2" style={{ fill: "#dfe9ef" }} />
      <circle cx="350" cy="107" r="4.5" style={fill("bd-accent-1")} />
      <circle cx="362" cy="107" r="4.5" style={fill("bd-accent-3")} />
      <rect x="338" y="114" width="14" height="5" rx="1.5" style={fill("bd-wood-2")} />
      <rect x="334" y="122" width="22" height="8" rx="1" style={{ fill: "#fff" }} />
      <rect x="380" y="108" width="16" height="22" rx="3" style={fill("bd-wood-2")} />
      <rect x="383" y="102" width="10" height="8" rx="2" style={{ fill: "var(--bd-wood)" }} />
      <rect x="236" y="116" width="30" height="14" rx="2" style={fill("bd-paper")} />
      <path d="M238 116 Q251 100 264 116 Z" style={{ fill: "#dfe9ef", opacity: 0.8 }} />
      <rect x="241" y="108" width="20" height="8" rx="2" style={fill("bd-accent-1")} />
      <rect x="272" y="118" width="22" height="12" rx="2" style={fill("bd-metal")} />
      <rect x="276" y="121" width="10" height="4" style={{ fill: "var(--bd-lamp-colour)", opacity: 0.85 }} />
      <Shadow cx={313} cy={174} rx={86} />

      <Table x={72} />
      <Chair x={36} />
      <Chair x={96} flip />
      <Table x={178} />
      <Chair x={142} />
      <Chair x={202} flip />

      <Plant x={394} base={172} h={30} pot="bd-accent-2" />

      {/* pendant lamps over the tables */}
      <PendantLamp x={72} drop={46} shade="bd-accent-3" width={30} />
      <PendantLamp x={178} drop={46} shade="bd-accent-3" width={30} />
    </g>
  );
}
