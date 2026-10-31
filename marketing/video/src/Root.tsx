import { Composition, getStaticFiles } from "remotion";
import { Main } from "./Main";
import { FPS, totalFrames } from "./script";

// The film renders without music when public/music.mp3 is missing.
const hasMusic = getStaticFiles().some((f) => f.name === "music.mp3");

export function Root() {
  return <Composition id="Main" component={Main} durationInFrames={totalFrames} fps={FPS} width={1920} height={1080} defaultProps={{ hasMusic }} />;
}
