import type { AvatarWho } from "./avatar-types";
import { Fabric, Neck, SHOULDERS, Strands, Under, fill, light, line, shade, streak, type AvatarLook } from "./avatar-parts";

type A2Who = Extract<AvatarWho, "priya" | "brandt" | "carlos" | "aylin" | "amma" | "stefan" | "ute" | "kowalski">;

/** A shirt or blouse collar under a jumper, cardigan or jacket. */
const Collar = ({ token = "bd-paper" }: { token?: string }) => (
  <path d="M41 75.6 L47 81 L50 77.4 L53 81 L59 75.6 L56 73.8 L50 77 L44 73.8 Z" style={fill(token)} />
);

/** Round or soft-square glasses, with a small shine on each lens. */
const Glasses = ({ r = 7.6, square = false, width = 1.4 }: { r?: number; square?: boolean; width?: number }) => (
  <g>
    {[41, 59].map((x) =>
      square ? (
        <rect key={x} x={x - r} y={51 - r * 0.8} width={r * 2} height={r * 1.6} rx="3" style={line("av-ink", width)} />
      ) : (
        <circle key={x} cx={x} cy="51" r={r} style={line("av-ink", width)} />
      ),
    )}
    <path d={`M${41 + r} 50.4 Q50 49 ${59 - r} 50.4`} style={line("av-ink", width - 0.2)} />
    <path d={`M${41 - r} 50 L30.6 49.2 M${59 + r} 50 L69.4 49.2`} style={line("av-ink", width - 0.2)} />
    <path d="M36 47 Q37.6 45.4 39.6 45.4" style={streak(0.7, 1.2)} />
    <path d="M54 47 Q55.6 45.4 57.6 45.4" style={streak(0.7, 1.2)} />
  </g>
);

/** Soft lines of age: forehead, crow's feet and laugh lines. `strength` from 0 to 1. */
const AgeLines = ({ strength = 0.34 }: { strength?: number }) => (
  <g style={{ ...line("av-ink", 0.9), opacity: strength }}>
    <path d="M40 36 Q50 33.6 60 36" />
    <path d="M33 54.6 L35.2 56 M67 54.6 L64.8 56" />
    <path d="M43 62 Q40.6 65.4 43 68 M57 62 Q59.4 65.4 57 68" />
  </g>
);

/** Tiny dots of stubble along the jaw and upper lip. */
const Stubble = () => (
  <g style={{ fill: "var(--av-ink)", opacity: 0.22 }}>
    {[[41, 65.4], [44, 67.2], [47, 68], [50, 68.2], [53, 68], [56, 67.2], [59, 65.4], [37.4, 62.4], [62.6, 62.4], [44, 64.8], [56, 64.8], [46, 59.2], [54, 59.2]].map(([x, y]) => (
      <circle key={`${x}-${y}`} cx={x} cy={y} r="0.55" />
    ))}
  </g>
);

const Earrings = ({ token }: { token: string }) => (
  <g>
    <circle cx="29.6" cy="56.6" r="1.6" style={fill(token)} />
    <circle cx="70.4" cy="56.6" r="1.6" style={fill(token)} />
    <circle cx="29.2" cy="56.1" r="0.6" style={light(0.6)} />
    <circle cx="70" cy="56.1" r="0.6" style={light(0.6)} />
  </g>
);

/**
 * The eight characters who join in A2 (story bible, content/story-bible-a2.md). Same head, eyes and moods as the A1 cast;
 * colours are CSS variables in learn.css.
 */
export const A2_LOOKS: Record<A2Who, AvatarLook> = {
  // Priya, 27: long black hair with a centre parting in a low ponytail over one shoulder, small gold studs, a teal cardigan.
  priya: {
    name: "Priya",
    background: "av-bg-priya",
    head: { sx: 0.96, sy: 1.04, skin: "av-skin-priya" },
    iris: "av-ink",
    brow: "av-hair-priya",
    lashes: true,
    adult: true,
    hairBack: <path d="M26.5 52 C24 30 36 18 50 18 C64 18 76 30 73.5 52 L73 60 L27 60 Z" style={fill("av-hair-priya")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-priya")} />
        <Fabric />
        <Neck skin="av-skin-priya" />
        {/* a light top under the open cardigan */}
        <path d="M42 74.6 Q50 80 58 74.6 L56 92 Q50 95 44 92 Z" style={fill("av-top-priya-2")} />
        <path d="M42 74.6 L45 99 M58 74.6 L55 99" style={line("av-top-priya", 2.2)} />
      </>
    ),
    accessories: (
      <g>
        <Earrings token="av-gold" />
        {/* the low ponytail falls forward over her left shoulder */}
        <path d="M66 58 C74 62 75 74 70.5 88 C67 86 65.5 76 64 64 Z" style={fill("av-hair-priya")} />
        <path d="M68 66 C70.6 72 70.4 79 68.6 85" style={streak(0.2, 1.1)} />
        <ellipse cx="66.6" cy="61" rx="2.8" ry="2" transform="rotate(25 66.6 61)" style={fill("av-top-priya")} />
      </g>
    ),
    hairFront: (
      <g>
        <path d="M28 49 C27 30 38 21 50.5 21.5 C63 21 73 30 72 49 C69 39 61 33.6 50.5 32 C40 33.6 31 39 28 49 Z" style={fill("av-hair-priya")} />
        <Under d="M28 49 C30 43 34 38.6 41 35.4 C35 39.4 31.4 44 30.6 50.4 Z M72 49 C70 43 66 38.6 60 35.4 C65 39.4 68.6 44 69.4 50.4 Z" hair="av-hair-priya" />
        <path d="M50.5 22 L50.5 31.6" style={{ stroke: "#000", opacity: 0.3, strokeWidth: 1, strokeLinecap: "round" }} />
        <path d="M37 26.6 Q43.6 22.4 49 22 M52 22 Q57.4 22.4 64 26.6" style={streak(0.26, 1.5)} />
        <Strands d="M46 23 Q40 29 34 40 M55 23 Q61 29 66 40" />
      </g>
    ),
  },
  // Herr Brandt, 58: short grey hair going back at the temples, rectangular glasses, kind lines, a blue-grey pullover over a collar.
  brandt: {
    name: "Herr Brandt",
    background: "av-bg-brandt",
    head: { sx: 1.02, sy: 1.04, skin: "av-skin-brandt" },
    iris: "av-ink",
    brow: "av-hair-brandt-2",
    hairBack: <path d="M28 50 C27 33 38 23.5 50 23.5 C62 23.5 73 33 72 50 L70 50 C68 42 32 42 30 50 Z" style={fill("av-hair-brandt")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-brandt")} />
        <Fabric />
        <Neck skin="av-skin-brandt" />
        <path d="M41 75 Q50 83.4 59 75 L56 73.8 Q50 79 44 73.8 Z" style={shade(0.12)} />
        <Collar />
      </>
    ),
    accessories: (
      <g>
        <AgeLines strength={0.36} />
        <Glasses square r={7.4} />
      </g>
    ),
    hairFront: (
      <g>
        {/* a high forehead: the hair starts further back at the temples */}
        <path d="M29.4 44 C29 30 39 23 50 23 C61 23 71 30 70.6 44 C69 37.6 65.6 33.6 60 32.4 C56 34 44 34 40 32.4 C34.4 33.6 31 37.6 29.4 44 Z" style={fill("av-hair-brandt")} />
        <path d="M38 27 Q50 22 62 27" style={streak(0.4)} />
        <Strands d="M43 25 Q40 28.6 38 32 M57 25 Q60 28.6 62 32" />
      </g>
    ),
  },
  // Carlos, 34: thick dark curls, a short beard, a big open face and a red-orange T-shirt.
  carlos: {
    name: "Carlos",
    background: "av-bg-carlos",
    head: { sx: 1.05, sy: 1, skin: "av-skin-carlos" },
    iris: "av-ink",
    brow: "av-hair-carlos",
    hairBack: <path d="M27 50 C25 30 36 19 50 19 C64 19 75 30 73 50 C70 40 62 34 50 34 C38 34 30 40 27 50 Z" style={fill("av-hair-carlos")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-carlos")} />
        <Fabric />
        <Neck skin="av-skin-carlos" />
        {/* a round T-shirt neckline */}
        <path d="M42 74.6 Q50 81 58 74.6" style={line("av-top-carlos-2", 2.4)} />
      </>
    ),
    accessories: (
      // a short beard round the jaw, with an opening for the mouth so every mood still shows
      <path
        d="M31.5 50 C32 63 40 70.8 50 70.8 C60 70.8 68 63 68.5 50 C67 57 63 60 58 59.6 C55 59.2 53 58.6 50 59.2 C47 58.6 45 59.2 42 59.6 C37 60 33 57 31.5 50 Z M43.4 63.6 A6.6 5.2 0 1 0 56.6 63.6 A6.6 5.2 0 1 0 43.4 63.6 Z"
        style={{ fill: "var(--av-hair-carlos)", opacity: 0.88, fillRule: "evenodd" }}
      />
    ),
    hairFront: (
      <g style={fill("av-hair-carlos")}>
        <path d="M28.6 46 C28 32 38 24 50 24 C62 24 72 32 71.4 46 C67 38 60 35 50 35 C40 35 33 38 28.6 46 Z" />
        {[[32.4, 38, 5.6], [37, 30.6, 6.4], [44.6, 25.6, 6.6], [53.6, 24.8, 6.8], [61.8, 28.4, 6.4], [67.6, 35.4, 5.8]].map(([cx, cy, r]) => (
          <circle key={`${cx}`} cx={cx} cy={cy} r={r} />
        ))}
        {[[38.6, 28.4], [46, 23.4], [55, 22.6], [63, 26.4]].map(([cx, cy]) => (
          <circle key={`s${cx}`} cx={cx} cy={cy} r="1.8" style={light(0.16)} />
        ))}
      </g>
    ),
  },
  // Aylin, 30: dark wavy hair in a neat bun, a calm face, a plum top with a soft round neck.
  aylin: {
    name: "Aylin",
    background: "av-bg-aylin",
    head: { sx: 0.97, sy: 1.03, skin: "av-skin-aylin" },
    iris: "av-hair-sophie",
    brow: "av-hair-aylin",
    lashes: true,
    adult: true,
    hairBack: (
      <g>
        <circle cx="50" cy="15.4" r="9.4" style={fill("av-hair-aylin")} />
        <path d="M43.6 12.6 Q50 8.6 56.4 12.6 M42.4 17.4 Q50 13.6 57.6 17.4" style={{ stroke: "#000", opacity: 0.14, strokeWidth: 1, fill: "none" }} />
        <circle cx="46.6" cy="11.8" r="2.6" style={light(0.2)} />
        <path d="M27 52 C25 30 36 19.6 50 19.6 C64 19.6 75 30 73 52 C71 41 62 34 50 34 C38 34 29 41 27 52 Z" style={fill("av-hair-aylin")} />
      </g>
    ),
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-aylin")} />
        <Fabric />
        <Neck skin="av-skin-aylin" />
        <path d="M41 75 Q50 83.4 59 75 L56 73.8 Q50 79 44 73.8 Z" style={shade(0.14)} />
      </>
    ),
    accessories: <Earrings token="av-gold" />,
    hairFront: (
      <g>
        {/* waves swept back from a side parting */}
        <path d="M28.4 48 C27.6 30 38 21.4 52 21.6 C64 21.8 72.6 30 71.8 47 C69 37 62 32 54 32.4 C49 34.6 45 32.6 40 35 C34.6 37.6 30.6 42 28.4 48 Z" style={fill("av-hair-aylin")} />
        <Under d="M28.4 48 C30.4 42.4 34.6 38 40 35 C35 39 32 43.6 31 49.6 Z" hair="av-hair-aylin" />
        <path d="M38 27 Q47 21.6 60 24.4" style={streak(0.28)} />
        <Strands d="M44 23 Q40 28 36 34 Q33 39 31 45 M59 23.6 Q65 28 68 36" />
      </g>
    ),
  },
  // Amma, 55: dark hair with grey streaks in a bun, thin round glasses, a small red bindi, a rose sari with a gold border over one shoulder.
  amma: {
    name: "Amma",
    background: "av-bg-amma",
    head: { sx: 1.02, sy: 1.02, skin: "av-skin-amma" },
    iris: "av-ink",
    brow: "av-hair-amma",
    lashes: true,
    hairBack: (
      <g>
        <circle cx="50" cy="16.6" r="8.6" style={fill("av-hair-amma")} />
        <path d="M45 13.6 Q50 10.6 55 13.6" style={{ ...line("av-hair-grey", 1.2), opacity: 0.8 }} />
        <path d="M27.4 52 C25.4 30 36.4 20 50 20 C63.6 20 74.6 30 72.6 52 C70.6 41 62 34.6 50 34.6 C38 34.6 29.4 41 27.4 52 Z" style={fill("av-hair-amma")} />
      </g>
    ),
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-amma-2")} />
        <Fabric />
        <Neck skin="av-skin-amma" />
        <path d="M42 75 Q50 81.6 58 75 L55.5 73.6 Q50 78.4 44.5 73.6 Z" style={shade(0.14)} />
        {/* the sari drape crosses from her right hip over her left shoulder, with a gold border */}
        <path d="M30 99 C40 90 52 82 62 75 C68 75.6 74 78 79 83 C70 88 58 94 50 99 Z" style={fill("av-top-amma")} />
        <path d="M62 75 C68 75.6 74 78 79 83" style={line("av-gold", 2)} />
        <path d="M30 99 C40 90 52 82 62 75" style={line("av-gold", 1.6)} />
      </>
    ),
    accessories: (
      <g>
        <AgeLines strength={0.28} />
        <circle cx="50" cy="44.6" r="1.25" style={fill("av-bindi")} />
        <Glasses r={7.4} width={1.1} />
        <Earrings token="av-gold" />
      </g>
    ),
    hairFront: (
      <g>
        {/* a centre parting, hair smoothed back, grey coming through at the front */}
        <path d="M29 47 C28.4 31 38.4 23 50 23 C61.6 23 71.6 31 71 47 C68 38.6 60 34.4 50 33.4 C40 34.4 32 38.6 29 47 Z" style={fill("av-hair-amma")} />
        <path d="M50 23.4 L50 33" style={{ stroke: "#000", opacity: 0.3, strokeWidth: 1, strokeLinecap: "round" }} />
        <path d="M47 24 Q40 27 35 34 M53 24 Q60 27 65 34" style={{ ...line("av-hair-grey", 1.3), opacity: 0.9 }} />
        <path d="M43 25.6 Q37 30 32.6 38 M57 25.6 Q63 30 67.4 38" style={{ ...line("av-hair-grey", 0.9), opacity: 0.6 }} />
      </g>
    ),
  },
  // Stefan Krüger, 42: short, neat brown hair, light stubble, a light-blue shirt with an open collar.
  stefan: {
    name: "Stefan",
    background: "av-bg-stefan",
    head: { sx: 1.03, sy: 1.02, skin: "av-skin-stefan" },
    iris: "av-top-sophie",
    brow: "av-hair-stefan",
    hairBack: <path d="M28 46 C27 28 38 20.4 50 20.4 C62 20.4 73 28 72 46 C68 36 60 32 50 32 C40 32 32 36 28 46 Z" style={fill("av-hair-stefan")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-stefan")} />
        <Fabric />
        <Neck skin="av-skin-stefan" />
        {/* an open shirt collar and a button placket */}
        <path d="M44.5 73.6 L50 82 L55.5 73.6 Q50 78 44.5 73.6 Z" style={fill("av-skin-stefan")} />
        <path d="M44.5 73.6 L39.6 74.6 L46.4 84 L50 82 Z M55.5 73.6 L60.4 74.6 L53.6 84 L50 82 Z" style={fill("av-top-stefan-2")} />
        <path d="M50 84 L50 99" style={line("av-top-stefan-2", 1)} />
        <circle cx="50" cy="90" r="0.9" style={fill("av-top-stefan-2")} />
      </>
    ),
    accessories: (
      <g>
        <Stubble />
        <g style={{ ...line("av-ink", 0.9), opacity: 0.22 }}>
          <path d="M41 36.4 Q50 34.4 59 36.4" />
        </g>
      </g>
    ),
    hairFront: (
      <g>
        {/* short on the sides, a little longer on top, combed to one side */}
        <path d="M28.6 42 C28 27 39 20.6 51 21 C63 21.4 72 28 71.4 42 C68 34 61 30.4 53 30.6 C47 31 44 33.6 38 33.6 C33.6 34 30.4 37 28.6 42 Z" style={fill("av-hair-stefan")} />
        <path d="M37 26 Q49 20 63 25.6" style={streak(0.3)} />
        <Strands d="M48 22 Q44 26 40 32 M58 22.6 Q62 25.6 65 30" />
      </g>
    ),
  },
  // Ute Maier, 60: short silver hair, light lines of age, a green sports jacket zipped up to a high collar.
  ute: {
    name: "Ute",
    background: "av-bg-ute",
    head: { sx: 1, sy: 1.03, skin: "av-skin-ute" },
    iris: "av-top-sophie",
    brow: "av-hair-brandt-2",
    lashes: true,
    hairBack: <path d="M27.6 54 C25.6 31 36.6 20.6 50 20.6 C63.4 20.6 74.4 31 72.4 54 C71 57 69.4 56 68.6 50 L31.4 50 C30.6 56 29 57 27.6 54 Z" style={fill("av-hair-ute")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-ute")} />
        <Fabric />
        <Neck skin="av-skin-ute" />
        {/* a high zipped collar and the zip */}
        <path d="M41.6 72 Q50 77 58.4 72 L59.4 79 Q50 84 40.6 79 Z" style={fill("av-top-ute-2")} />
        <path d="M50 81 L50 99" style={line("av-top-ute-2", 1.4)} />
        <rect x="48.8" y="80.6" width="2.4" height="3.4" rx="0.6" style={fill("bd-metal")} />
      </>
    ),
    accessories: <AgeLines strength={0.32} />,
    hairFront: (
      <g>
        {/* a short pixie cut with a few soft tufts */}
        <path d="M28.8 47 C28 30 38.6 22.4 50 22.4 C61.4 22.4 72 30 71.2 47 C69.4 39 65 35 60 34 L57 37 L54.6 33.6 L50 36.4 L46 33.4 L42 36.6 C35 36 31 40 28.8 47 Z" style={fill("av-hair-ute")} />
        <path d="M37.4 27 Q50 21.6 62.6 27" style={streak(0.5)} />
        <Strands d="M42 24.6 Q39 29 37 34 M50 23 Q50 28 50 34 M58 24.6 Q61 29 63 34" />
      </g>
    ),
  },
  // Frau Kowalski, 50: a sleek auburn bob, rectangular glasses on a chain, a navy blazer over a white blouse.
  kowalski: {
    name: "Frau Kowalski",
    background: "av-bg-kowalski",
    head: { sx: 0.97, sy: 1.04, skin: "av-skin-kowalski" },
    iris: "av-ink",
    brow: "av-hair-kowalski",
    lashes: true,
    adult: true,
    hairBack: (
      <g>
        <path d="M25.6 52 C23.4 29 35 17.6 50 17.6 C65 17.6 76.6 29 74.4 52 L74.4 64 C70 66.6 67 65.6 66 62 L34 62 C33 65.6 30 66.6 25.6 64 Z" style={fill("av-hair-kowalski")} />
        <Under d="M29.4 54 L29.6 63.6 Q32.4 65.4 34 62 L34 54 Z M70.6 54 L70.4 63.6 Q67.6 65.4 66 62 L66 54 Z" hair="av-hair-kowalski" />
      </g>
    ),
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-kowalski")} />
        <Fabric />
        <Neck skin="av-skin-kowalski" />
        {/* a white blouse in the V of the blazer, and the lapels */}
        <path d="M42.6 74.4 L50 90 L57.4 74.4 Q50 79 42.6 74.4 Z" style={fill("bd-paper")} />
        <path d="M42.6 74.4 L38 76.4 L43.6 82 L41.6 84 L50 92 Z M57.4 74.4 L62 76.4 L56.4 82 L58.4 84 L50 92 Z" style={fill("av-top-kowalski-2")} />
      </>
    ),
    accessories: (
      <g>
        <Glasses square r={7.2} width={1.3} />
        {/* the glasses chain hangs from the arms down behind the ears */}
        <path d="M30.6 49.2 Q28 60 33 68 M69.4 49.2 Q72 60 67 68" style={{ ...line("av-gold", 0.7), strokeDasharray: "0.8 0.9" }} />
      </g>
    ),
    hairFront: (
      <g>
        {/* a side parting with the hair swept across the forehead */}
        <path d="M28 50 C27 30 38 20.4 47 20.6 C62 20.8 73.4 30 72 50 C69 40 62 34 55 31.6 C48 33.6 37 38.6 28 50 Z" style={fill("av-hair-kowalski")} />
        <Under d="M28 50 C31 44 36 40 42 36.6 C36.6 40.6 32.4 45 31 51.4 Z" hair="av-hair-kowalski" />
        <path d="M45 22.4 Q56 21.4 66 27.6" style={streak(0.3)} />
        <Strands d="M46 22 Q40 30 33 41 M56 23 Q63 29 68 39" />
      </g>
    ),
  },
};
