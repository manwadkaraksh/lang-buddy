// Renders the film, its poster frame and an .srt caption file to out/.
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({ serveUrl, id: "Main" });
mkdirSync("out", { recursive: true });

await renderMedia({ serveUrl, composition, codec: "h264", outputLocation: "out/lang-buddy.mp4", onProgress: ({ progress }) => process.stdout.write(`\r${Math.round(progress * 100)}%`) });
console.log("\nout/lang-buddy.mp4");

// Poster: the end card once everything is on screen.
await renderStill({ serveUrl, composition, frame: composition.durationInFrames - 20, output: "out/lang-buddy-poster.png" });
console.log("out/lang-buddy-poster.png");

// Captions, timed to when each one appears on screen (kept in step with the scenes by hand).
const { scenes, order, TRANSITION, FPS } = await import("../src/script.ts").catch(() => ({}));
if (!scenes) {
  console.log("Skipped the .srt (script.ts could not be imported by node).");
} else {
  const cues = [];
  let start = 0;
  for (const key of order) {
    const sc = scenes[key];
    const lines = sc.captions ?? [sc.caption ?? sc.title ?? sc.pitch].filter(Boolean);
    const per = sc.duration / lines.length;
    lines.forEach((text, i) => cues.push({ from: start + i * per, to: start + (i + 1) * per, text }));
    start += sc.duration - TRANSITION;
  }
  const t = (f) => {
    const ms = Math.round((f / FPS) * 1000);
    const p = (n, w = 2) => String(n).padStart(w, "0");
    return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`;
  };
  writeFileSync("out/lang-buddy.srt", cues.map((c, i) => `${i + 1}\n${t(c.from)} --> ${t(c.to)}\n${c.text}\n`).join("\n"));
  console.log("out/lang-buddy.srt");
}
