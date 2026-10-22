import type { Mood } from "./avatar-types";

const INK = { stroke: "var(--av-ink)", fill: "none", strokeWidth: 1.8, strokeLinecap: "round" } as const;

// Every character shares these 4 eye shapes, 4 mouth shapes and 4 sets of eyebrows, picked by mood.
const EYES: Record<Mood, React.ReactNode> = {
  neutral: (
    <>
      <circle cx="43" cy="46" r="2" />
      <circle cx="57" cy="46" r="2" />
    </>
  ),
  happy: (
    <>
      <path d="M40 47.5 Q43 43.5 46 47.5" {...INK} />
      <path d="M54 47.5 Q57 43.5 60 47.5" {...INK} />
    </>
  ),
  // Looking off to one side, both eyes the same size: unsure, not winking.
  confused: (
    <>
      <circle cx="44" cy="45.2" r="2.2" />
      <circle cx="58" cy="45.2" r="2.2" />
    </>
  ),
  surprised: (
    <>
      <circle cx="43" cy="46" r="3" />
      <circle cx="57" cy="46" r="3" />
    </>
  ),
};

const BROWS: Record<Mood, string[]> = {
  neutral: ["M39.5 39.5 L46.5 39.5", "M53.5 39.5 L60.5 39.5"],
  happy: ["M39.5 40 Q43 37.5 46.5 40", "M53.5 40 Q57 37.5 60.5 40"],
  // One brow raised and arched, the other pulled down towards the middle.
  confused: ["M39.5 37.8 Q43 34.6 46.5 36.6", "M53.5 41 L60.5 38.8"],
  surprised: ["M39.5 36.5 Q43 34 46.5 36.5", "M53.5 36.5 Q57 34 60.5 36.5"],
};

const MOUTHS: Record<Mood, React.ReactNode> = {
  neutral: <path d="M45.5 56 L54.5 56" {...INK} />,
  happy: <path d="M44 54.5 Q50 61.5 56 54.5" {...INK} />,
  confused: <path d="M45.5 58 Q50 56.2 54.5 55.6" {...INK} />,
  surprised: <ellipse cx="50" cy="57" rx="2.6" ry="3.4" style={{ fill: "var(--av-ink)" }} />,
};

/** Eyes, eyebrows, mouth and cheeks for one mood. The eyes are their own group so they can blink. */
export function AvatarFace({ mood }: { mood: Mood }) {
  return (
    <g>
      <circle cx="38.5" cy="52" r="3.2" style={{ fill: "var(--av-blush)", opacity: mood === "happy" ? 0.6 : 0.3 }} />
      <circle cx="61.5" cy="52" r="3.2" style={{ fill: "var(--av-blush)", opacity: mood === "happy" ? 0.6 : 0.3 }} />
      <g className="lb-eyes" style={{ fill: "var(--av-ink)" }}>
        {EYES[mood]}
      </g>
      {BROWS[mood].map((d) => (
        <path key={d} d={d} {...INK} strokeWidth={1.5} />
      ))}
      {MOUTHS[mood]}
    </g>
  );
}
