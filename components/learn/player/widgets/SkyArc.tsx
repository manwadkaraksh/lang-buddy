import { useId } from "react";
import { cn } from "@/lib/utils";
import { arcPoint, isNight, skyPhase, ARC } from "./sky";

const STARS = [
  { x: 26, y: 22, r: 1.4 },
  { x: 58, y: 12, r: 1 },
  { x: 92, y: 20, r: 1.6 },
  { x: 128, y: 10, r: 1 },
  { x: 162, y: 24, r: 1.4 },
  { x: 176, y: 48, r: 1 },
  { x: 40, y: 54, r: 1 },
];

/**
 * The sky for the clock step: a dotted arc, a horizon, and the sun or the moon sitting on the arc at the chosen hour.
 * It is a picture only (the time is written next to it), so it is hidden from screen readers. The sun glides along the
 * arc; the player's motion switch and the OS setting turn the gliding off.
 */
export function SkyArc({ hour, from, to }: { hour: number; from: number; to: number }) {
  const maskId = useId();
  const night = isNight(hour);
  const { x, y } = arcPoint(hour, from, to);
  const phase = skyPhase(hour);

  return (
    <svg aria-hidden viewBox="0 0 200 112" className="mx-auto block h-auto w-full max-w-[17rem]" data-phase={phase}>
      <defs>
        <mask id={maskId}>
          <rect width="40" height="40" x="-20" y="-20" fill="white" />
          <circle cx="5" cy="-3" r="10" fill="black" />
        </mask>
      </defs>
      <g className={cn("fill-ink transition-opacity duration-300 motion-reduce:transition-none", night ? "opacity-40" : "opacity-0")}>
        {STARS.map((star) => (
          <circle key={`${star.x}-${star.y}`} cx={star.x} cy={star.y} r={star.r} />
        ))}
      </g>
      <path
        d={`M ${ARC.cx - ARC.radius} ${ARC.cy} A ${ARC.radius} ${ARC.radius} 0 0 1 ${ARC.cx + ARC.radius} ${ARC.cy}`}
        fill="none"
        className="stroke-ink-2/50"
        strokeWidth="2"
        strokeDasharray="0.1 6"
        strokeLinecap="round"
      />
      <line x1="10" y1={ARC.cy} x2="190" y2={ARC.cy} className="stroke-ink-2/40" strokeWidth="1.5" strokeLinecap="round" />
      <g style={{ transform: `translate(${x}px, ${y}px)` }} className="transition-transform duration-300 ease-out motion-reduce:transition-none">
        <g className={cn("transition-opacity duration-300 motion-reduce:transition-none", night ? "opacity-0" : "opacity-100")}>
          <circle r="17" className="fill-sky-sun" opacity="0.22" />
          <circle r="10" className="fill-sky-sun" />
        </g>
        <g className={cn("transition-opacity duration-300 motion-reduce:transition-none", night ? "opacity-100" : "opacity-0")}>
          <circle r="10" mask={`url(#${maskId})`} className="fill-sky-moon" />
        </g>
      </g>
    </svg>
  );
}
