import { interpolate, useCurrentFrame } from "remotion";
import { scenes } from "../script";
import { light } from "../theme";
import { CaptionPair, Scene } from "../ui";
import { Sfx } from "../Sfx";

const s = scenes.hook;

/** A German sentence types itself, wobbles with confusion; the captions name the problem. */
export function Hook() {
  const frame = useCurrentFrame();
  const fromBlack = interpolate(frame, [0, 14], [1, 0], { extrapolateRight: "clamp" });
  const shown = Math.floor(interpolate(frame, [6, 38], [0, s.german.de.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }));
  const wobble = interpolate(frame, [40, 46, 70], [0, 1, 0.35], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  let count = 0;
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 90 }}>
        <div lang="de" style={{ fontSize: 120, fontWeight: 800, letterSpacing: "-0.035em", whiteSpace: "nowrap" }}>
          {s.german.de.split(" ").map((w, i) => {
            const visible = w.slice(0, Math.max(0, shown - count));
            count += w.length + 1;
            const rot = Math.sin(frame * 0.9 + i * 1.7) * 4 * wobble;
            const dy = Math.cos(frame * 0.8 + i * 2.1) * 10 * wobble;
            return (
              <span key={i} style={{ display: "inline-block", marginRight: "0.28em", transform: `translateY(${dy}px) rotate(${rot}deg)`, minWidth: visible ? undefined : 0 }}>
                {visible}
              </span>
            );
          })}
          <span style={{ display: "inline-block", width: 6, height: 110, marginLeft: -20, verticalAlign: "-0.1em", background: light.brand, opacity: shown < s.german.de.length && frame % 16 < 10 ? 1 : 0 }} />
        </div>
        <CaptionPair lines={s.captions} at={[44, 0]} switchAt={72} size={72} color={light.ink2} style={{ height: 80, textAlign: "center", minWidth: 1200 }} />
      </div>
      <div style={{ position: "absolute", inset: 0, background: "#0E1110", opacity: fromBlack }} />
      {/* A soft key tick as the sentence types, a bump when it wobbles, a pop for each caption */}
      {Array.from({ length: 11 }, (_, i) => (
        <Sfx key={i} at={6 + i * 3} name="tick" volume={0.12} />
      ))}
      <Sfx at={40} name="thud" volume={0.25} />
      <Sfx at={44} name="pop" volume={0.15} />
      <Sfx at={72} name="pop" volume={0.15} />
    </Scene>
  );
}
