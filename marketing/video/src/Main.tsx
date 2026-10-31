import { linearTiming, TransitionSeries } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import React from "react";
import { AbsoluteFill, Html5Audio as Audio, interpolate, staticFile } from "remotion";
import "./scene/learn.css";
import { Ask } from "./scenes/Ask";
import { Dictionary } from "./scenes/Dictionary";
import { End } from "./scenes/End";
import { Hook } from "./scenes/Hook";
import { Lessons } from "./scenes/Lessons";
import { Meet } from "./scenes/Meet";
import { Notes } from "./scenes/Notes";
import { Practice } from "./scenes/Practice";
import { Weak } from "./scenes/Weak";
import { Sfx } from "./Sfx";
import { order, scenes, totalFrames, TRANSITION } from "./script";

const SCENES: Record<(typeof order)[number], React.FC> = { hook: Hook, meet: Meet, lessons: Lessons, ask: Ask, dictionary: Dictionary, notes: Notes, weak: Weak, practice: Practice, end: End };
// Slides between the product moments, fades into and out of the dark scene and the bookends.
const SLIDES = new Set(["lessons", "ask", "dictionary", "notes", "practice"]);

// Frame at which each transition starts, for the whoosh.
const transitionStarts = order.slice(0, -1).map((_, i) => order.slice(0, i + 1).reduce((n, k) => n + scenes[k].duration, 0) - (i + 1) * TRANSITION);

export function Main({ hasMusic }: { hasMusic: boolean }) {
  return (
    <AbsoluteFill style={{ background: "#FBFBF9" }}>
      <TransitionSeries>
        {order.flatMap((key, i) => {
          const Scene = SCENES[key];
          const items = [
            <TransitionSeries.Sequence key={key} durationInFrames={scenes[key].duration}>
              <Scene />
            </TransitionSeries.Sequence>,
          ];
          const next = order[i + 1];
          if (next) {
            items.push(
              <TransitionSeries.Transition
                key={`${key}-t`}
                presentation={SLIDES.has(next) && SLIDES.has(key) ? slide({ direction: "from-right" }) : fade()}
                timing={linearTiming({ durationInFrames: TRANSITION })}
              />
            );
          }
          return items;
        })}
      </TransitionSeries>
      {transitionStarts.map((at) => (
        <Sfx key={at} at={at} name="whoosh" volume={0.22} />
      ))}
      {hasMusic && (
        <Audio
          src={staticFile("music.mp3")}
          volume={(f) => 0.45 * interpolate(f, [0, 10, totalFrames - 45, totalFrames], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      )}
    </AbsoluteFill>
  );
}
