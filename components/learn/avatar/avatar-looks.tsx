import type { AvatarWho } from "./avatar-types";

const fill = (token: string) => ({ fill: `var(--${token})` });
const line = (token: string, width = 1.4) => ({ stroke: `var(--${token})`, strokeWidth: width, fill: "none" });

/** What makes each character look like themselves. Colours are CSS variables (learn.css), never hex. */
export type AvatarLook = {
  name: string;
  /** Round backdrop behind the figure. */
  background: string;
  head: { rx: number; ry: number; skin: string };
  /** Hair or a hat behind the head. */
  hairBack?: React.ReactNode;
  /** Shoulders, clothes and neck. */
  body: React.ReactNode;
  /** Drawn over the face: glasses, moustache. */
  accessories?: React.ReactNode;
  /** Fringe, hat or beanie over the forehead. */
  hairFront?: React.ReactNode;
};

// The shoulders end on the circle (radius 50 around 50,50), so nothing needs clipping.
const SHOULDERS = "M15 85.7 C16 74 30 69 50 69 C70 69 84 74 85 85.7 A50 50 0 0 1 15 85.7 Z";
const Neck = ({ skin }: { skin: string }) => <rect x="44.5" y="58" width="11" height="14" rx="3" style={fill(skin)} />;

/**
 * Four generic faces for walk-ons (the `extra` speaker): a seller, a receptionist, a waiter and so on. A recurring
 * walk-on keeps the same number in the lesson JSON, so Herr Becker always looks like Herr Becker.
 */
export const EXTRA_LOOKS: AvatarLook[] = [0, 1, 2, 3].map((n) => ({
  name: "Someone",
  background: `av-bg-x${n}`,
  head: { rx: 17, ry: 18.5, skin: `av-skin-x${n}` },
  hairBack:
    n === 1 ? <path d="M30 44 Q28 22 50 21 Q72 22 70 44 L73 72 Q62 76 58 64 L42 64 Q38 76 27 72 Z" style={fill("av-hair-x1")} /> : n === 3 ? <circle cx="50" cy="21" r="8" style={fill("av-hair-x3")} /> : undefined,
  body: (
    <>
      <path d={SHOULDERS} style={fill(`av-top-x${n}`)} />
      <Neck skin={`av-skin-x${n}`} />
    </>
  ),
  hairFront:
    n === 1 ? (
      <path d="M32 43 Q33 24 52 23 Q69 24 68 41 Q58 28 44 34 Q36 37 32 43 Z" style={fill("av-hair-x1")} />
    ) : (
      <path d="M32 41 Q33 24 50 24 Q67 24 68 41 Q62 34 50 35 Q38 34 32 41 Z" style={fill(`av-hair-x${n}`)} />
    ),
}));

export const AVATAR_LOOKS: Record<AvatarWho, AvatarLook> = {
  maya: {
    name: "Maya",
    background: "av-bg-maya",
    head: { rx: 17, ry: 19, skin: "av-skin-maya" },
    hairBack: <path d="M31 44 Q30 22 50 22 Q70 22 69 44 L70 62 Q66 64 63 60 L63 48 L37 48 L37 60 Q34 64 30 62 Z" style={fill("av-hair-maya")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-maya")} />
        <Neck skin="av-skin-maya" />
        <path d="M43 69 Q50 76 57 69" style={fill("av-skin-maya")} />
      </>
    ),
    hairFront: <path d="M33 41 Q36 24 50 24 Q64 24 67 41 Q60 33 50 35 Q40 33 33 41 Z" style={fill("av-hair-maya")} />,
  },
  jonas: {
    name: "Jonas",
    background: "av-bg-jonas",
    head: { rx: 18, ry: 18, skin: "av-skin-jonas" },
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-jonas")} />
        <Neck skin="av-skin-jonas" />
        <path d="M42 69 L50 80 L58 69 Z" style={fill("av-top-jonas-2")} />
        <path d="M50 80 L50 98" style={line("av-top-jonas-2", 1.6)} />
      </>
    ),
    hairFront: (
      <>
        {/* Sits high on the head so the eyebrows stay visible for every mood. */}
        <path d="M31 33 Q32 13 50 13 Q68 13 69 33 Z" style={fill("av-beanie")} />
        <rect x="30" y="26" width="40" height="8" rx="4" style={fill("av-beanie-2")} />
        <circle cx="50" cy="11" r="4.5" style={fill("av-beanie")} />
      </>
    ),
  },
  schulz: {
    name: "Frau Schulz",
    background: "av-bg-schulz",
    head: { rx: 16, ry: 18, skin: "av-skin-schulz" },
    hairBack: <circle cx="50" cy="21" r="8.5" style={fill("av-hair-schulz")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-schulz")} />
        <Neck skin="av-skin-schulz" />
        {[38, 44, 50, 56, 62].map((x) => (
          <circle key={x} cx={x} cy={x === 50 ? 76 : 73.5} r="1.3" style={fill("av-top-schulz-2")} />
        ))}
      </>
    ),
    accessories: (
      <>
        <circle cx="43" cy="46" r="5.6" style={line("av-ink", 1.2)} />
        <circle cx="57" cy="46" r="5.6" style={line("av-ink", 1.2)} />
        <path d="M48.6 45.5 L51.4 45.5" style={line("av-ink", 1.2)} />
      </>
    ),
    hairFront: <path d="M34 41 Q35 25 50 25 Q65 25 66 41 Q60 33 50 34 Q40 33 34 41 Z" style={fill("av-hair-schulz")} />,
  },
  ozturk: {
    name: "Herr Öztürk",
    background: "av-bg-ozturk",
    head: { rx: 18, ry: 19.5, skin: "av-skin-ozturk" },
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-ozturk")} />
        <Neck skin="av-skin-ozturk" />
        <path d="M38 79 L62 79 L64 95 L36 95 Z" style={fill("av-apron")} />
      </>
    ),
    accessories: <path d="M41 52.5 Q45.5 50 50 52.2 Q54.5 50 59 52.5 Q54.5 56 50 54.4 Q45.5 56 41 52.5 Z" style={fill("av-hair-ozturk")} />,
    hairFront: <path d="M32 41 Q33 24 50 24 Q67 24 68 41 Q62 34 50 35 Q38 34 32 41 Z" style={fill("av-hair-ozturk")} />,
  },
  lena: {
    name: "Lena",
    background: "av-bg-lena",
    head: { rx: 16.5, ry: 18.5, skin: "av-skin-lena" },
    hairBack: <path d="M66 36 Q84 40 80 62 Q78 70 72 66 Q76 52 66 46 Z M34 36 Q31 24 50 23 Q69 24 66 36 L66 50 L34 50 Z" style={fill("av-hair-lena")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-lena")} />
        <Neck skin="av-skin-lena" />
      </>
    ),
    hairFront: (
      <>
        <path d="M33 42 Q35 24 52 24 Q66 25 67 42 Q55 31 33 42 Z" style={fill("av-hair-lena")} />
        <circle cx="68" cy="40" r="3.6" style={fill("av-scrunchie")} />
      </>
    ),
  },
  sophie: {
    name: "Sophie",
    background: "av-bg-sophie",
    head: { rx: 16.5, ry: 18.5, skin: "av-skin-sophie" },
    // Long chestnut hair worn down, side-parted: Maya's younger sister, but nothing like Maya's bob.
    hairBack: <path d="M30 44 Q28 22 50 21 Q72 22 70 44 L73 72 Q62 76 58 64 L42 64 Q38 76 27 72 Z" style={fill("av-hair-sophie")} />,
    body: (
      <>
        <path d={SHOULDERS} style={fill("av-top-sophie")} />
        <Neck skin="av-skin-sophie" />
        <path d="M40 69 Q50 79 60 69" style={line("av-top-sophie-2", 2)} />
        <path d="M45 76 L45 88 M55 76 L55 88" style={line("av-top-sophie-2", 1.4)} />
      </>
    ),
    hairFront: <path d="M32 43 Q33 24 52 23 Q69 24 68 41 Q58 28 44 34 Q36 37 32 43 Z" style={fill("av-hair-sophie")} />,
  },
};
