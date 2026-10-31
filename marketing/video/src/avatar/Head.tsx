// Copied from components/learn/avatar (the app). Re-copy if the cast changes.
/**
 * The head all characters share: a big, round, soft face with small ears, in the proportions of an adorable animated
 * character. `sx` and `sy` make it rounder, longer or broader.
 */
const HEAD = "M29 46 C29 31 38 24 50 24 C62 24 71 31 71 46 C71 59 62 68 50 68 C38 68 29 59 29 46 Z";

export function Head({ skin, sx = 1, sy = 1 }: { skin: string; sx?: number; sy?: number }) {
  const skinFill = { fill: `var(--${skin})` };
  const transform = `translate(50 47) scale(${sx} ${sy}) translate(-50 -47)`;
  return (
    <g transform={transform}>
      {/* small ears */}
      <circle cx="29.2" cy="51" r="3.4" style={skinFill} />
      <circle cx="70.8" cy="51" r="3.4" style={skinFill} />
      <circle cx="29.6" cy="51.2" r="1.6" style={{ fill: "#000", opacity: 0.1 }} />
      <circle cx="70.4" cy="51.2" r="1.6" style={{ fill: "#000", opacity: 0.1 }} />
      <path d={HEAD} style={skinFill} />
      {/* a soft shadow under the hair and under the chin */}
      <path d="M29 44 C30 34 39 30 50 30 C61 30 70 34 71 44 C63 37 37 37 29 44 Z" style={{ fill: "#000", opacity: 0.07 }} />
      <path d="M36 63 C41 68.6 46 69.4 50 69.4 C54 69.4 59 68.6 64 63 C59 66.4 41 66.4 36 63 Z" style={{ fill: "#000", opacity: 0.06 }} />
    </g>
  );
}
