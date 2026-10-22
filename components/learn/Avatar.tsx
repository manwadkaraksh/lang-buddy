import { cn } from "@/lib/utils";
import { AvatarFace } from "./avatar/AvatarFace";
import { AVATAR_LOOKS, EXTRA_LOOKS } from "./avatar/avatar-looks";
import { EXTRA_LOOK_COUNT, type AvatarWho, type Mood } from "./avatar/avatar-types";

export const MIN_AVATAR_SIZE = 24;
export const MAX_AVATAR_SIZE = 400;

// Spreads the idle bob and blink, so a group of avatars never moves in step.
const PHASE: Record<AvatarWho, number> = { maya: 0, jonas: 0.9, schulz: 1.7, ozturk: 2.4, lena: 3.1, sophie: 3.8 };

/**
 * One of the five characters as a round SVG avatar. Each has their own head, hair, skin and clothes; all share the
 * same eyes, mouths and eyebrows, which change with `mood`. With `motion` on, it bobs and blinks, and plays a short
 * reaction when the mood changes (happy hops, surprised pops, confused tilts); `reactionDelay` (seconds) times that
 * reaction to when the character speaks. `decorative` hides it from screen readers where the name is printed beside it.
 * A walk-on is `who="extra"`: `look` (0 to 3) picks one of four generic faces and `name` is what a screen reader hears.
 */
export function Avatar({
  who,
  look: extraLook = 0,
  name,
  mood = "neutral",
  size = 64,
  motion = true,
  decorative = false,
  reactionDelay = 0,
  className,
}: {
  who: AvatarWho | "extra";
  look?: number;
  name?: string;
  mood?: Mood;
  size?: number;
  motion?: boolean;
  decorative?: boolean;
  reactionDelay?: number;
  className?: string;
}) {
  const look = who === "extra" ? { ...EXTRA_LOOKS[Math.abs(Math.trunc(extraLook)) % EXTRA_LOOK_COUNT], name: name ?? "Someone" } : AVATAR_LOOKS[who];
  const px = Math.min(MAX_AVATAR_SIZE, Math.max(MIN_AVATAR_SIZE, size));
  const phase = who === "extra" ? 1.3 + (extraLook % EXTRA_LOOK_COUNT) * 0.7 : PHASE[who];
  const reacts = motion && mood !== "neutral";
  return (
    <svg
      viewBox="0 0 100 100"
      width={px}
      height={px}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : `${look.name}, ${mood}`}
      aria-hidden={decorative ? true : undefined}
      className={cn("shrink-0", motion && "lb-avatar", className)}
      style={{ "--bob-delay": `${phase * -1}s`, "--blink-delay": `${phase}s` } as React.CSSProperties}
    >
      <circle cx="50" cy="50" r="50" style={{ fill: `var(--${look.background})` }} />
      {/* key={mood} restarts the reaction each time the mood changes */}
      <g key={mood} className={cn(reacts && "lb-react", reacts && `lb-react-${mood}`)} style={{ "--react-delay": `${reactionDelay}s` } as React.CSSProperties}>
        {look.hairBack}
        {look.body}
        <ellipse cx="50" cy="46" rx={look.head.rx} ry={look.head.ry} style={{ fill: `var(--${look.head.skin})` }} />
        <AvatarFace mood={mood} />
        {look.accessories}
        {look.hairFront}
        {/* A small question mark beside the head, so "confused" reads even at 24 px. */}
        {mood === "confused" && (
          <>
            <path d="M72 22 Q72 16.5 78 16.5 Q84 16.5 84 21.5 Q84 25 78 27 L78 30" style={{ fill: "none", stroke: "var(--av-qmark)", strokeWidth: 2.2, strokeLinecap: "round" }} />
            <circle cx="78" cy="35" r="1.5" style={{ fill: "var(--av-qmark)" }} />
          </>
        )}
      </g>
    </svg>
  );
}
