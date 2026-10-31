// Renders one PNG per scene (a frame near the end of each, once everything is on screen) to out/stills/.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { order, scenes, TRANSITION } from "../src/script.ts";

// Pass scene names to render only those: npm run stills -- lessons notes
const only = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Main" });
mkdirSync("out/stills", { recursive: true });

let start = 0;
for (const [i, key] of order.entries()) {
  const d = scenes[key].duration;
  if (only.length === 0 || only.includes(key)) {
    const output = `out/stills/${i + 1}-${key}.png`;
    await renderStill({ serveUrl, composition, frame: start + d - TRANSITION - 4, output });
    console.log(output);
  }
  start += d - TRANSITION;
}
