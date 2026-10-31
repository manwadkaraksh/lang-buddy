// Copied from components/learn/avatar (the app). Re-copy if the cast changes.
import type { Mood } from "./avatar-types";

const INK = { stroke: "var(--av-ink)", fill: "none", strokeLinecap: "round", strokeLinejoin: "round" } as const;
const WHITE = { fill: "#fff" } as const;
const EYE_Y = 51;

/** One big glossy eye: a coloured iris, a dark pupil, a large and a small highlight, and a rim of light along the bottom. `dx` looks to one side. */
function Eye({ cx, iris, grow = 1, dx = 0 }: { cx: number; iris: string; grow?: number; dx?: number }) {
  const x = cx + dx;
  const rx = 4.3 * grow;
  const ry = 5.4 * grow;
  return (
    <g>
      <ellipse cx={x} cy={EYE_Y} rx={rx} ry={ry} style={{ fill: `var(--${iris})` }} />
      <ellipse cx={x} cy={EYE_Y - 0.4} rx={rx * 0.62} ry={ry * 0.66} style={{ fill: "var(--av-ink)" }} />
      <ellipse cx={x} cy={EYE_Y + ry * 0.62} rx={rx * 0.62} ry={ry * 0.26} style={{ ...WHITE, opacity: 0.28 }} />
      <circle cx={x + rx * 0.36} cy={EYE_Y - ry * 0.4} r={1.95 * grow} style={{ ...WHITE, opacity: 0.98 }} />
      <circle cx={x - rx * 0.4} cy={EYE_Y + ry * 0.34} r={0.95 * grow} style={{ ...WHITE, opacity: 0.85 }} />
    </g>
  );
}

// Every character shares these eyes, eyebrows and mouths, picked by mood.
function eyes(mood: Mood, iris: string, g = 1): React.ReactNode {
  switch (mood) {
    case "happy":
      // Closed, smiling eyes: two upturned arcs.
      return (
        <>
          <path d="M36.2 52.4 Q41 46 45.8 52.4" {...INK} strokeWidth={2.3} />
          <path d="M54.2 52.4 Q59 46 63.8 52.4" {...INK} strokeWidth={2.3} />
        </>
      );
    case "surprised":
      return (
        <g className="lb-eyes">
          <Eye cx={41} iris={iris} grow={1.12 * g} />
          <Eye cx={59} iris={iris} grow={1.12 * g} />
        </g>
      );
    case "confused":
      // Looking off to one side, both eyes the same size: unsure, not winking.
      return (
        <g className="lb-eyes">
          <Eye cx={41} iris={iris} dx={1.5} grow={g} />
          <Eye cx={59} iris={iris} dx={1.5} grow={g} />
        </g>
      );
    default:
      return (
        <g className="lb-eyes">
          <Eye cx={41} iris={iris} grow={g} />
          <Eye cx={59} iris={iris} grow={g} />
        </g>
      );
  }
}

/** Tiny lashes at the outer corner of each eye, for a sweeter look. */
function Lashes({ mood }: { mood: Mood }) {
  const y = mood === "happy" ? 51 : 47.4;
  const dy = mood === "happy" ? 1.2 : 1.6;
  return (
    <>
      <path d={`M36.6 ${y} L34.8 ${y - dy}`} {...INK} strokeWidth={1.5} />
      <path d={`M63.4 ${y} L65.2 ${y - dy}`} {...INK} strokeWidth={1.5} />
    </>
  );
}

const BROWS: Record<Mood, string[]> = {
  neutral: ["M36.4 42.8 Q41 40.8 45.2 42.2", "M54.8 42.2 Q59 40.8 63.6 42.8"],
  happy: ["M36.4 42 Q41 39.4 45.2 41.4", "M54.8 41.4 Q59 39.4 63.6 42"],
  // One brow raised and arched, the other pulled down towards the middle.
  confused: ["M36.4 41 Q41 37.6 45.2 39.6", "M54.8 43 L63.6 41.2"],
  surprised: ["M36.4 39.8 Q41 36.6 45.2 38.8", "M54.8 38.8 Q59 36.6 63.6 39.8"],
};

const LIPS = { fill: "var(--av-blush)" } as const;

const MOUTHS: Record<Mood, React.ReactNode> = {
  neutral: <path d="M46.4 62 Q50 65.2 53.6 62" {...INK} strokeWidth={1.7} />,
  happy: (
    <>
      <path d="M44.6 60.8 Q50 69.2 55.4 60.8 Q50 63 44.6 60.8 Z" style={{ fill: "var(--av-ink)", stroke: "var(--av-ink)", strokeWidth: 1.2, strokeLinejoin: "round" }} />
      <path d="M46.4 61.6 Q50 63.2 53.6 61.6 Q50 64.6 46.4 61.6 Z" style={WHITE} />
      <ellipse cx="50" cy="65.6" rx="2.6" ry="1.3" style={LIPS} />
    </>
  ),
  confused: <path d="M46 63 Q48.4 60.8 50 62.8 Q51.6 64.8 54 62.2" {...INK} strokeWidth={1.7} />,
  surprised: (
    <>
      <ellipse cx="50" cy="63.4" rx="2.6" ry="3.4" style={{ fill: "var(--av-ink)" }} />
      <ellipse cx="50" cy="65" rx="1.6" ry="1.2" style={LIPS} />
    </>
  ),
};

/** Eyes, eyebrows, nose, mouth and cheeks for one mood. `iris` is the eye colour and `brow` the eyebrow colour (both CSS variables). */
export function AvatarFace({ mood, iris = "av-ink", brow = "av-ink", lashes = false, adult = false }: { mood: Mood; iris?: string; brow?: string; lashes?: boolean; adult?: boolean }) {
  // Adults get slightly smaller eyes, defined lids and lips, and softer cheeks.
  const blush = (mood === "happy" ? 0.7 : mood === "surprised" ? 0.5 : 0.42) * (adult ? 0.62 : 1);
  return (
    <g>
      <ellipse cx="34.6" cy="58" rx="5.4" ry="3.4" style={{ fill: "var(--av-blush)", opacity: blush }} />
      <ellipse cx="65.4" cy="58" rx="5.4" ry="3.4" style={{ fill: "var(--av-blush)", opacity: blush }} />
      {/* a tiny button nose */}
      <path d="M48.8 57 Q50 58.4 51.2 57" {...INK} strokeWidth={1.1} style={{ opacity: 0.5 }} />
      {eyes(mood, iris, adult ? 0.88 : 1)}
      {lashes ? <Lashes mood={mood} /> : null}
      {adult && mood !== "happy" ? (
        <>
          <path d="M36.2 49 Q41 43.6 45.8 48" {...INK} strokeWidth={1.4} />
          <path d="M54.2 48 Q59 43.6 63.8 49" {...INK} strokeWidth={1.4} />
        </>
      ) : null}
      {BROWS[mood].map((d) => (
        <path key={d} d={d} {...INK} stroke={`var(--${brow})`} strokeWidth={1.8} style={{ opacity: 0.85 }} />
      ))}
      {adult && mood === "neutral" ? (
        <>
          <path d="M45 62.2 Q47.8 60.4 50 61.6 Q52.2 60.4 55 62.2 Q50 66.4 45 62.2 Z" style={LIPS} />
          <path d="M45.4 62.2 Q50 63.6 54.6 62.2" {...INK} strokeWidth={0.9} style={{ opacity: 0.55 }} />
        </>
      ) : (
        MOUTHS[mood]
      )}
    </g>
  );
}
