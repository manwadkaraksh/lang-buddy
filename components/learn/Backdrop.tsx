import type { z } from "zod";
import type { TimeOfDay } from "@/lib/content/schema";
import { cn } from "@/lib/utils";
import { SCENE_COMPONENTS, SCENE_SETTING, type SceneName } from "./scenes/scene-registry";

export type TimeName = z.infer<typeof TimeOfDay>;

/**
 * Decorative flat SVG scene behind the dialogue. The size comes from the parent (it fills it, anchored to the floor).
 * The time of day only sets CSS variables (sky, window light, lamp glow, sun or moon, tint); see learn.css.
 */
export function Backdrop({ scene, time, className }: { scene: SceneName; time: TimeName; className?: string }) {
  const Scene = SCENE_COMPONENTS[scene];
  return (
    <div aria-hidden className={cn("lb-scene overflow-hidden", className)} data-scene={scene} data-setting={SCENE_SETTING[scene]} data-time={time}>
      <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" className="block size-full">
        <Scene />
        <rect width="400" height="240" style={{ fill: "var(--bd-tint)", opacity: "var(--bd-tint-o)" }} />
        <rect width="400" height="240" style={{ fill: "#000", opacity: "var(--bd-dim)" }} />
      </svg>
    </div>
  );
}
