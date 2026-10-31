// Copied from components/learn/avatar (the app). Re-copy if the cast changes.
import type { AvatarWho } from "./avatar-types";

const fill = (token: string) => ({ fill: `var(--${token})` });
const line = (token: string, width = 1.4) => ({ stroke: `var(--${token})`, strokeWidth: width, fill: "none", strokeLinecap: "round" as const });
const shade = (opacity: number) => ({ fill: "#000", opacity });
const light = (opacity: number) => ({ fill: "#fff", opacity });
const streak = (opacity = 0.3, width = 1.8) => ({ stroke: "#fff", strokeWidth: width, fill: "none", strokeLinecap: "round" as const, opacity });

/** What makes each character look like themselves. Colours are CSS variables (learn.css), never hex. */
export type AvatarLook = {
  name: string;
  /** Round backdrop behind the figure. */
  background: string;
  /** The shared head; `sx` and `sy` make it rounder, longer or broader. */
  head: { sx: number; sy: number; skin: string };
  /** The colour variables for the eyes and the eyebrows. */
  iris: string;
  brow: string;
  /** Tiny lashes at the outer corners of the eyes. */
  lashes?: boolean;
  /** A grown-up face: smaller eyes, defined lids and lips, softer cheeks. */
  adult?: boolean;
  /** Hair or a hat behind the head. */
  hairBack?: React.ReactNode;
  /** Shoulders, clothes and neck. */
  body: React.ReactNode;
  /** Drawn over the face: glasses, moustache, lines of age. */
  accessories?: React.ReactNode;
  /** Fringe, hat or beanie over the forehead. */
  hairFront?: React.ReactNode;
};

// The small, rounded shoulders end on the circle (radius 50 around 50,50), so nothing needs clipping.
const SHOULDERS = "M17.5 88 C19 79 32 74 50 74 C68 74 81 79 82.5 88 A50 50 0 0 1 17.5 88 Z";

const Neck = ({ skin }: { skin: string }) => (
  <g>
    <rect x="44.5" y="63" width="11" height="14" rx="4" style={fill(skin)} />
    <path d="M44.5 66 L55.5 66 L55.5 72 Q50 76 44.5 72 Z" style={shade(0.1)} />
  </g>
);

/** A soft highlight along the shoulders so the clothes are not flat. */
const Fabric = () => (
  <g>
    <path d="M21 84 C25 78 36 75.5 50 75.5 C64 75.5 75 78 79 84 C71 80 61 78.4 50 78.4 C39 78.4 29 80 21 84 Z" style={light(0.18)} />
    <path d="M30 96 C31 89 34 84 38 80 L35 98 Z M70 96 C69 89 66 84 62 80 L65 98 Z" style={shade(0.06)} />
  </g>
);

/** A darker layer inside the hair, for depth. */
const Under = ({ d, hair }: { d: string; hair: string }) => (
  <g>
    <path d={d} style={fill(hair)} />
    <path d={d} style={shade(0.18)} />
  </g>
);

/** A few darker strands, so hair is not one flat shape. */
const Strands = ({ d }: { d: string }) => <path d={d} style={{ stroke: "#000", opacity: 0.14, strokeWidth: 0.9, fill: "none", strokeLinecap: "round" }} />;

/**
 * Four generic faces for walk-ons (the `extra` speaker): a seller, a receptionist, a waiter and so on. A recurring
 * walk-on keeps the same number in the lesson JSON, so Herr Becker always looks like Herr Becker.
 */
export const EXTRA_LOOKS: AvatarLook[] = [0, 1, 2, 3].map((n) => ({
  name: "Someone",
  background: `av-bg-x${n}`,
  head: { sx: 1, sy: 1, skin: `av-skin-x${n}` },
  iris: "av-ink",
  brow: `av-hair-x${n}`,
  lashes: n === 1 || n === 3,
  hairBack:
    n === 1 ? (
      // Long hair with two braids falling in front.
      <g>
        <path d="M26 52 C24 30 36 18.5 50 18.5 C64 18.5 76 30 74 52 L75 66 C72 70 67 68 66 64 L65 52 L35 52 L34 64 C33 68 28 70 25 66 Z" style={fill("av-hair-x1")} />
      </g>
    ) : n === 3 ? (
      <g>
        <circle cx="50" cy="15.5" r="9.5" style={fill("av-hair-x3")} />
        <circle cx="46.6" cy="12.4" r="3" style={light(0.22)} />
        <path d="M27 52 C25 30 36 19.5 50 19.5 C64 19.5 75 30 73 52 C71 41 62 34 50 34 C38 34 29 41 27 52 Z" style={fill("av-hair-x3")} />
      </g>
    ) : undefined,
  body: (
    <>
      <path d={SHOULDERS} style={fill(`av-top-x${n}`)} />
      <Fabric />
      <Neck skin={`av-skin-x${n}`} />
      <path d="M42 75 Q50 83 58 75 L55.5 73.6 Q50 78.4 44.5 73.6 Z" style={shade(0.14)} />
    </>
  ),
  accessories:
    n === 1 ? (
      <g>
        {[33.4, 66.6].map((x) => (
          <g key={x}>
            <path d={`M${x - 3} 64 Q${x - 5} 72 ${x - 3} 80 Q${x} 84 ${x + 3} 80 Q${x + 5} 72 ${x + 3} 64 Z`} style={fill("av-hair-x1")} />
            <path d={`M${x - 2.4} 69 L${x + 2.4} 71 M${x - 2.6} 75 L${x + 2.6} 77`} style={{ stroke: "#000", opacity: 0.16, strokeWidth: 1, strokeLinecap: "round" }} />
            <circle cx={x} cy="83" r="2" style={fill("av-scrunchie")} />
          </g>
        ))}
      </g>
    ) : n === 2 ? (
      <g>
        <circle cx="41" cy="51" r="7.2" style={line("av-ink", 1.2)} />
        <circle cx="59" cy="51" r="7.2" style={line("av-ink", 1.2)} />
        <path d="M48.2 50.4 Q50 49 51.8 50.4" style={line("av-ink", 1.1)} />
        <path d="M34 50 L31.6 49.4 M66 50 L68.4 49.4" style={line("av-ink", 1)} />
      </g>
    ) : undefined,
  hairFront:
    n === 1 ? (
      <g>
        <path d="M28.5 48 C28 30 39 21 51 22 C63 23 72 31 71.5 48 C69 38 61 33 51 33.5 C42 34 34 38 28.5 48 Z" style={fill("av-hair-x1")} />
        <path d="M38 27 Q50 21.5 62 27" style={streak()} />
      </g>
    ) : (
      <g>
        <path d="M28 46 C27.5 29 38 21 50 21 C62 21 72.5 29 72 46 C68 37 60 33.5 50 34 C40 33.5 32 37 28 46 Z" style={fill(`av-hair-x${n}`)} />
        <path d="M37 26 Q50 20.5 63 26" style={streak()} />
      </g>
    ),
}));

export const AVATAR_LOOKS: Record<AvatarWho, AvatarLook> = {
  // Maya, 27: a dark chin-length bob with a side-swept fringe and a little bow, a sunny yellow jumper.
  maya: {
    name: "Maya",
    background: "av-bg-maya",
    head: { sx: 0.95, sy: 1.05, skin: "av-skin-maya" },
    iris: "av-ink",
    brow: "av-hair-maya",
    lashes: true,
    adult: true,
    hairBack: (
      <g>
        <path d="M25.5 52 C23 29 35 16 50 16 C65 16 77 29 74.5 52 L75.5 66 C74 71 68 72 66 67 L66 52 L34 52 L34 67 C32 72 26 71 24.5 66 Z" style={fill("av-hair-maya")} />
        <Under d="M29 54 L29.5 66 Q31 70 34 67 L34 54 Z M71 54 L70.5 66 Q69 70 66 67 L66 54 Z" hair="av-hair-maya" />
      </g>
    ),
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-maya")} />
        <Fabric />
        <Neck skin="av-skin-maya" />
        <path d="M41 75 Q50 83.4 59 75 L56 73.8 Q50 79 44 73.8 Z" style={shade(0.12)} />
        {/* a shirt collar under the jumper */}
        <path d="M41 75.6 L47 81 L50 77.4 L53 81 L59 75.6 L56 73.8 L50 77 L44 73.8 Z" style={fill("bd-paper")} />
      </>
    ),
    accessories: (
      <g>
        <circle cx="29.6" cy="56.6" r="1.6" style={fill("av-top-maya")} />
        <circle cx="70.4" cy="56.6" r="1.6" style={fill("av-top-maya")} />
      </g>
    ),
    hairFront: (
      <g>
        <path d="M28 49 C27 29 39 19.5 52 20.5 C65 21.5 73 30 71.5 49 C69 38 61 31.5 52 33 C43 34.5 34 39 28 49 Z" style={fill("av-hair-maya")} />
        <Under d="M28 49 C30 43 34 39 40 36 C34 39.5 31 43.5 30.4 50 Z" hair="av-hair-maya" />
        <path d="M36 26 Q49 19 65 26.5" style={streak()} />
        <Strands d="M45 21 Q40 29 35 40 M56 21 Q56 27 61 32 M66 25 Q70 33 70 44" />
      </g>
    ),
  },
  // Jonas, 29: a big orange beanie with a bobble, friendly stubble, a grey hoodie with its drawstrings.
  jonas: {
    name: "Jonas",
    background: "av-bg-jonas",
    head: { sx: 1.03, sy: 1, skin: "av-skin-jonas" },
    iris: "av-top-jonas",
    brow: "av-hair-x1",
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-jonas")} />
        <Fabric />
        <Neck skin="av-skin-jonas" />
        {/* the hood round the neck and two drawstrings */}
        <path d="M33 78 C38 73.4 44 73.4 47 76 L50 80 L53 76 C56 73.4 62 73.4 67 78 C62 77 56 78 50 84 C44 78 38 77 33 78 Z" style={fill("av-top-jonas-2")} />
        <path d="M46.4 80 L45.6 91 M53.6 80 L54.4 91" style={line("av-top-jonas-2", 1.6)} />
        <circle cx="45.6" cy="92" r="1.5" style={fill("av-beanie-2")} />
        <circle cx="54.4" cy="92" r="1.5" style={fill("av-beanie-2")} />
      </>
    ),
    accessories: (
      <g style={{ fill: "var(--av-ink)", opacity: 0.22 }}>
        {[[41, 65.4], [44, 67.2], [47, 68], [50, 68.2], [53, 68], [56, 67.2], [59, 65.4], [37.4, 62.4], [62.6, 62.4], [44, 64.8], [56, 64.8]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="0.55" />
        ))}
      </g>
    ),
    hairFront: (
      <g>
        {/* the beanie sits high so the eyebrows stay visible for every mood */}
        <path d="M27.5 33 C26 11 38 3.5 50 3.5 C62 3.5 74 11 72.5 33 Z" style={fill("av-beanie")} />
        <path d="M26.6 26 L73.4 26 L74 37 C61 40 39 40 26 37 Z" style={fill("av-beanie-2")} />
        {[33, 39, 45, 51, 57, 63, 69].map((x) => (
          <path key={x} d={`M${x} 27 L${x} 38`} style={{ stroke: "#000", opacity: 0.12, strokeWidth: 1.2 }} />
        ))}
        <circle cx="50" cy="4" r="5.6" style={fill("av-beanie")} />
        <circle cx="48" cy="2.4" r="2" style={light(0.3)} />
        <path d="M34 13 Q41 7 50 7" style={streak(0.28, 2)} />
      </g>
    ),
  },
  // Frau Schulz, 78: fluffy white hair in a bun with little curls, round glasses, soft wrinkles, a lilac cardigan with a brooch.
  schulz: {
    name: "Frau Schulz",
    background: "av-bg-schulz",
    head: { sx: 1, sy: 1.03, skin: "av-skin-schulz" },
    iris: "av-ink",
    brow: "av-hair-schulz",
    hairBack: (
      <g>
        <circle cx="50" cy="15.5" r="10.5" style={fill("av-hair-schulz")} />
        <circle cx="46.4" cy="12" r="3.2" style={light(0.4)} />
        <path d="M43 20 Q50 24 57 20" style={{ stroke: "#000", opacity: 0.1, strokeWidth: 1.4, fill: "none" }} />
        <path d="M26 54 C23 30 35 18.5 50 18.5 C65 18.5 77 30 74 54 C73 58 69 56 68 50 L67 44 L33 44 L32 50 C31 56 27 58 26 54 Z" style={fill("av-hair-schulz")} />
        {/* fluffy curls round the face */}
        <circle cx="26.6" cy="53" r="5.4" style={fill("av-hair-schulz")} />
        <circle cx="73.4" cy="53" r="5.4" style={fill("av-hair-schulz")} />
        <circle cx="29" cy="60" r="3.6" style={fill("av-hair-schulz")} />
        <circle cx="71" cy="60" r="3.6" style={fill("av-hair-schulz")} />
        <path d="M24 52 Q26 49 29 51 M71 51 Q74 49 76 52" style={{ stroke: "#000", opacity: 0.1, strokeWidth: 1, fill: "none" }} />
      </g>
    ),
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-schulz")} />
        <Fabric />
        <Neck skin="av-skin-schulz" />
        {/* a blouse collar under a cardigan with buttons and a brooch */}
        <path d="M42 75 L50 86 L58 75 L55.5 73.6 Q50 79 44.5 73.6 Z" style={fill("av-top-schulz-2")} />
        <path d="M50 86 L50 99" style={line("av-top-schulz-2", 1)} />
        {[89, 94].map((y) => (
          <circle key={y} cx="50" cy={y} r="1.3" style={fill("av-top-schulz-2")} />
        ))}
        <circle cx="62" cy="82" r="2.8" style={fill("av-scrunchie")} />
        <circle cx="61.2" cy="81.2" r="0.9" style={light(0.7)} />
      </>
    ),
    accessories: (
      <g>
        {/* soft, kind wrinkles: forehead, crow's feet, laugh lines and little bags under the eyes */}
        <g style={{ ...line("av-qmark", 0.9), opacity: 0.4 }}>
          <path d="M39 34 Q50 31.4 61 34 M41 36.8 Q50 34.8 59 36.8" />
          <path d="M31.4 53.6 L34.6 55 M31.2 57 L34.4 57.4 M68.6 53.6 L65.4 55 M68.8 57 L65.6 57.4" />
          <path d="M37 57 Q41 59 45 57 M55 57 Q59 59 63 57" style={{ opacity: 0.7 }} />
          <path d="M42.6 59 Q40.4 63 42.6 67 M57.4 59 Q59.6 63 57.4 67" />
        </g>
        {/* round glasses */}
        <circle cx="41" cy="51" r="7.8" style={line("av-ink", 1.5)} />
        <circle cx="59" cy="51" r="7.8" style={line("av-ink", 1.5)} />
        <path d="M48.8 50.4 Q50 49 51.2 50.4" style={line("av-ink", 1.3)} />
        <path d="M33.2 50 L30.6 49.2 M66.8 50 L69.4 49.2" style={line("av-ink", 1.3)} />
        <path d="M36 47 Q37.6 45.4 39.6 45.4" style={streak(0.7, 1.2)} />
        <path d="M54 47 Q55.6 45.4 57.6 45.4" style={streak(0.7, 1.2)} />
      </g>
    ),
    hairFront: (
      <g>
        <path d="M29.5 46 C30.5 31 40 24.5 50 24.5 C60 24.5 69.5 31 70.5 46 C65 37.5 59 34.6 50 35 C41 34.6 35 37.5 29.5 46 Z" style={fill("av-hair-schulz")} />
        <path d="M38 29 Q50 23.6 62 29" style={streak(0.45)} />
        <Strands d="M40 27 Q37 32 35 38 M60 27 Q63 32 65 38" />
      </g>
    ),
  },
  // Herr Öztürk, 54: a round, warm face, short dark hair going grey at the temples, a big moustache, laugh lines, an apron.
  ozturk: {
    name: "Herr Öztürk",
    background: "av-bg-ozturk",
    head: { sx: 1.06, sy: 1.01, skin: "av-skin-ozturk" },
    iris: "av-ink",
    brow: "av-hair-ozturk",
    hairBack: <path d="M28 46 C27 28 38 20 50 20 C62 20 73 28 72 46 C68 36 60 32 50 32 C40 32 32 36 28 46 Z" style={fill("av-hair-ozturk")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-ozturk")} />
        <Fabric />
        <Neck skin="av-skin-ozturk" />
        <path d="M42 75 L50 81 L58 75 L55.5 73.6 Q50 78 44.5 73.6 Z" style={shade(0.16)} />
        {/* an apron with straps and a pocket */}
        <path d="M38 82 C45 79 55 79 62 82 L65 99 L35 99 Z" style={fill("av-apron")} />
        <path d="M43 75.6 L39.4 82 M57 75.6 L60.6 82" style={line("av-apron", 2.4)} />
        <rect x="44" y="90" width="12" height="7" rx="1.5" style={shade(0.07)} />
      </>
    ),
    accessories: (
      <g>
        {/* a big, friendly moustache and warm laugh lines */}
        <path d="M40 59.6 Q45 56 50 58.6 Q55 56 60 59.6 Q55 64 50 61.6 Q45 64 40 59.6 Z" style={fill("av-hair-ozturk")} />
        <path d="M41.4 58.8 Q45.6 57 49 58.4" style={streak(0.22, 1)} />
        <g style={{ ...line("av-ink", 0.9), opacity: 0.34 }}>
          <path d="M40 36 Q50 33.6 60 36 M42 38.6 Q50 36.8 58 38.6" />
          <path d="M36.6 57.6 Q41 59.6 45.4 57.6 M54.6 57.6 Q59 59.6 63.4 57.6" style={{ opacity: 0.7 }} />
          <path d="M33 54.6 L35.2 56 M67 54.6 L64.8 56" />
          <path d="M43 62 Q40.6 65.4 43 68 M57 62 Q59.4 65.4 57 68" />
        </g>
      </g>
    ),
    hairFront: (
      <g>
        <path d="M28.5 42 C28 28 39 21.5 50 21.5 C61 21.5 72 28 71.5 42 C67 34 60 31.4 50 31.8 C40 31.4 33 34 28.5 42 Z" style={fill("av-hair-ozturk")} />
        <path d="M38 26 Q50 21 62 26" style={streak()} />
        <Strands d="M44 23 Q41 27 38 31 M56 23 Q59 27 62 31" />
        {/* grey at the temples and a high forehead */}
        <path d="M29.2 39 Q30 35.4 32.6 33.4 M70.8 39 Q70 35.4 67.4 33.4" style={{ ...line("av-hair-schulz", 2), opacity: 0.95 }} />
        <path d="M40 32 Q50 29.6 60 32" style={{ stroke: "#000", opacity: 0.1, strokeWidth: 1, fill: "none" }} />
      </g>
    ),
  },
  // Lena, 31: golden hair in a bouncy high ponytail tied with a scrunchie, a pink top.
  lena: {
    name: "Lena",
    background: "av-bg-lena",
    head: { sx: 0.96, sy: 1.04, skin: "av-skin-lena" },
    iris: "av-top-sophie",
    brow: "av-hair-sophie",
    lashes: true,
    adult: true,
    hairBack: (
      <g>
        {/* the ponytail swings out to the side */}
        <path d="M62 24 C80 16 92 30 84 52 C80 62 74 64 71 58 C76 50 74 40 64 36 Z" style={fill("av-hair-lena")} />
        <path d="M68 28 C78 26 83 36 80 48" style={streak(0.3, 1.4)} />
        <path d="M26 52 C23 30 35 18.5 50 18.5 C65 18.5 77 30 74 52 C72 41 62 34 50 34 C38 34 28 41 26 52 Z" style={fill("av-hair-lena")} />
      </g>
    ),
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-lena")} />
        <Fabric />
        <Neck skin="av-skin-lena" />
        <path d="M41 75 Q50 83.4 59 75 L56 73.8 Q50 79 44 73.8 Z" style={shade(0.12)} />
        <path d="M41 75.6 L47 81 L50 77.4 L53 81 L59 75.6 L56 73.8 L50 77 L44 73.8 Z" style={fill("bd-paper")} />
      </>
    ),
    accessories: (
      <g>
        <circle cx="29.6" cy="56.6" r="1.6" style={fill("av-top-maya")} />
        <circle cx="70.4" cy="56.6" r="1.6" style={fill("av-top-maya")} />
      </g>
    ),
    hairFront: (
      <g>
        <path d="M28 48 C27 29 39 20 52 21 C65 22 73 31 72 48 C68 36 54 32.4 42 37.6 C36 40 31 43.4 28 48 Z" style={fill("av-hair-lena")} />
        <Under d="M28 48 C30 43 34 40 40 37.6 C34 41 31 45 30.4 50 Z" hair="av-hair-lena" />
        <path d="M37 26 Q50 20 65 26.5" style={streak(0.34)} />
        <Strands d="M47 22 Q42 30 36 41 M58 23 Q57 29 62 34" />
        <ellipse cx="66.4" cy="30.4" rx="4.6" ry="5" transform="rotate(20 66.4 30.4)" style={fill("av-scrunchie")} />
        <ellipse cx="65" cy="28.6" rx="1.4" ry="1.6" style={light(0.4)} />
      </g>
    ),
  },
  // Sophie, 24: long, wavy chestnut hair with a side part and a little star clip, a sprinkle of freckles and a cosy teal scarf.
  sophie: {
    name: "Sophie",
    background: "av-bg-sophie",
    head: { sx: 1, sy: 0.99, skin: "av-skin-sophie" },
    iris: "av-hair-sophie",
    brow: "av-hair-sophie",
    lashes: true,
    hairBack: (
      <g>
        <path d="M25 52 C22 29 35 16 50 16 C65 16 78 29 75 52 L78 80 Q67 88 62 71 L38 71 Q33 88 22 80 Z" style={fill("av-hair-sophie")} />
        <Under d="M28 56 C27 64 28 72 25 79 Q31 81 34 72 L35 58 Z M72 56 C73 64 72 72 75 79 Q69 81 66 72 L65 58 Z" hair="av-hair-sophie" />
        <path d="M29 62 Q30 71 27 77 M71 62 Q70 71 73 77" style={{ stroke: "#fff", opacity: 0.16, strokeWidth: 1.4, fill: "none", strokeLinecap: "round" }} />
      </g>
    ),
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-sophie")} />
        <Fabric />
        <Neck skin="av-skin-sophie" />
        {/* a cosy scarf with a tail */}
        <path d="M39 75.6 Q50 85 61 75.6 L60 80.6 Q50 90 40 80.6 Z" style={fill("av-top-sophie-2")} />
        <path d="M45 83 L44 94 L50 92 L49.6 85 Z" style={fill("av-top-sophie-2")} />
        <path d="M44.6 87 L49.4 86.4" style={streak(0.3, 1)} />
      </>
    ),
    accessories: (
      <g style={{ fill: "var(--av-hair-sophie)", opacity: 0.55 }}>
        {[[33, 57], [36, 59.2], [39, 57.4], [61, 57.4], [64, 59.2], [67, 57], [35, 55], [65, 55]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="0.6" />
        ))}
      </g>
    ),
    hairFront: (
      <g>
        <path d="M28 48 C27.5 29 39 20.5 53 21 C66 21.5 73 32 72 48 C66 31.5 53 30 42 36.4 C36 39.6 31 43.4 28 48 Z" style={fill("av-hair-sophie")} />
        <Under d="M28 48 C30 43.6 35 40 42 36.4 C36 40.4 32 45 31 50.4 Z" hair="av-hair-sophie" />
        <path d="M38 26.4 Q51 20.4 66 27" style={streak(0.3)} />
        <Strands d="M48 22 Q42 31 35 43 M58 23 Q58 30 63 35 M67 27 Q71 36 70.6 46" />
        {/* a little star clip */}
        <path d="M36 31 L37.2 33.6 L40 34 L38 35.8 L38.6 38.6 L36 37.2 L33.4 38.6 L34 35.8 L32 34 L34.8 33.6 Z" style={fill("av-top-maya")} />
      </g>
    ),
  },
};
