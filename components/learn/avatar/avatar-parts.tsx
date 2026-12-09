// Shared drawing helpers for the avatar looks (avatar-looks.tsx for A1, avatar-looks-a2.tsx for A2).
export const fill = (token: string) => ({ fill: `var(--${token})` });
export const line = (token: string, width = 1.4) => ({ stroke: `var(--${token})`, strokeWidth: width, fill: "none", strokeLinecap: "round" as const });
export const shade = (opacity: number) => ({ fill: "#000", opacity });
export const light = (opacity: number) => ({ fill: "#fff", opacity });
export const streak = (opacity = 0.3, width = 1.8) => ({ stroke: "#fff", strokeWidth: width, fill: "none", strokeLinecap: "round" as const, opacity });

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
export const SHOULDERS = "M17.5 88 C19 79 32 74 50 74 C68 74 81 79 82.5 88 A50 50 0 0 1 17.5 88 Z";

export const Neck = ({ skin }: { skin: string }) => (
  <g>
    <rect x="44.5" y="63" width="11" height="14" rx="4" style={fill(skin)} />
    <path d="M44.5 66 L55.5 66 L55.5 72 Q50 76 44.5 72 Z" style={shade(0.1)} />
  </g>
);

/** A soft highlight along the shoulders so the clothes are not flat. */
export const Fabric = () => (
  <g>
    <path d="M21 84 C25 78 36 75.5 50 75.5 C64 75.5 75 78 79 84 C71 80 61 78.4 50 78.4 C39 78.4 29 80 21 84 Z" style={light(0.18)} />
    <path d="M30 96 C31 89 34 84 38 80 L35 98 Z M70 96 C69 89 66 84 62 80 L65 98 Z" style={shade(0.06)} />
  </g>
);

/** A darker layer inside the hair, for depth. */
export const Under = ({ d, hair }: { d: string; hair: string }) => (
  <g>
    <path d={d} style={fill(hair)} />
    <path d={d} style={shade(0.18)} />
  </g>
);

/** A few darker strands, so hair is not one flat shape. */
export const Strands = ({ d }: { d: string }) => <path d={d} style={{ stroke: "#000", opacity: 0.14, strokeWidth: 0.9, fill: "none", strokeLinecap: "round" }} />;
