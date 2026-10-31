import { Html5Audio as Audio, Sequence, staticFile } from "remotion";

/** A short UI sound at frame `at` of the current scene. */
export function Sfx({ at, name, volume = 0.35 }: { at: number; name: "tap" | "click" | "bong" | "pop" | "thud" | "whoosh" | "tick"; volume?: number }) {
  return (
    <Sequence from={at} durationInFrames={45} layout="none">
      <Audio src={staticFile(`sfx/${name}.ogg`)} volume={volume} />
    </Sequence>
  );
}
