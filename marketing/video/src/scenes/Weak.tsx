import { BookOpen, ClipboardCheck, Library, MessageCircle, NotebookPen, TrendingUp, Dumbbell, X } from "lucide-react";
import { interpolate, useCurrentFrame } from "remotion";
import { scenes } from "../script";
import { articles, dark } from "../theme";
import { CaptionPair, Rise, Scene, useIn } from "../ui";
import { Sfx } from "../Sfx";

const s = scenes.weak;
const c = dark;
const CENTRE = { x: 960, y: 640 };
const SRC_X = 330;
const OUT_X = 1590;
const srcY = (i: number) => 330 + i * 150;
const outY = (i: number) => 440 + i * 200;
const SRC_ICONS = [BookOpen, ClipboardCheck, MessageCircle, Library, NotebookPen];
const OUT_ICONS = [Dumbbell, MessageCircle, TrendingUp];

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

type Pt = { x: number; y: number };
const curve = (a: Pt, b: Pt) => {
  const mx = (a.x + b.x) / 2;
  return { d: `M${a.x},${a.y} C${mx},${a.y} ${mx},${b.y} ${b.x},${b.y}`, at: (t: number) => bez(a, { x: mx, y: a.y }, { x: mx, y: b.y }, b, t) };
};
function bez(p0: Pt, p1: Pt, p2: Pt, p3: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y,
  };
}

const inLines = s.sources.map((_, i) => curve({ x: SRC_X + 120, y: srcY(i) }, { x: CENTRE.x - 230, y: CENTRE.y }));
const outLines = s.outputs.map((_, i) => curve({ x: CENTRE.x + 230, y: CENTRE.y }, { x: OUT_X - 120, y: outY(i) }));
// Which source each signal chip travels from (Quizzes, Words, Ask), and when.
const chips = [
  { line: 1, start: 34 },
  { line: 3, start: 50 },
  { line: 2, start: 66 },
];

function Node({ x, y, label, Icon, delay }: { x: number; y: number; label: string; Icon: typeof BookOpen; delay: number }) {
  const p = useIn(delay);
  return (
    <div style={{ position: "absolute", left: x - 120, top: y - 38, width: 240, height: 76, borderRadius: 999, background: c.surface, border: `2px solid ${c.line}`, display: "flex", alignItems: "center", gap: 14, paddingLeft: 26, boxSizing: "border-box", fontSize: 30, fontWeight: 700, opacity: p, transform: `scale(${0.8 + 0.2 * p})` }}>
      <Icon size={30} color={c.brandInk} /> {label}
    </div>
  );
}

/** The heart of the film: every answer and question flows into "Your weak spots", which feeds Practice, Ask and Progress. */
export function Weak() {
  const frame = useCurrentFrame();
  const inDraw = interpolate(frame, [8, 34], [0, 1], clamp);
  const outDraw = interpolate(frame, [128, 152], [0, 1], clamp);
  const centre = useIn(20);
  const pulse = frame > 100 ? 1 + 0.03 * Math.sin((frame - 100) / 5) : 1;
  return (
    <Scene c={c}>
      <CaptionPair lines={s.captions} at={[6, 0]} switchAt={98} size={84} color={c.ink} style={{ position: "absolute", left: 0, right: 0, top: 70, textAlign: "center" }} />
      <svg width={1920} height={1080} style={{ position: "absolute", inset: 0 }}>
        {inLines.map((l, i) => (
          <path key={i} d={l.d} fill="none" stroke={c.line} strokeWidth={4} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - inDraw} />
        ))}
        {outLines.map((l, i) => (
          <path key={i} d={l.d} fill="none" stroke={c.brand} strokeWidth={5} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - outDraw} />
        ))}
      </svg>
      {s.sources.map((label, i) => (
        <Node key={label} x={SRC_X} y={srcY(i)} label={label} Icon={SRC_ICONS[i]} delay={4 + i * 3} />
      ))}
      {chips.map(({ line, start }, i) => {
        const t = interpolate(frame, [start, start + 34], [0, 1], clamp);
        if (frame < start || t >= 1) return null;
        const p = inLines[line].at(t);
        const sig = s.signals[i];
        return (
          <div key={i} style={{ position: "absolute", left: p.x, top: p.y, transform: "translate(-50%,-50%)", zIndex: 5, whiteSpace: "nowrap", display: "flex", alignItems: "center", gap: 10, background: c.surface, border: `2px solid ${c.line}`, borderRadius: 999, padding: "10px 18px", fontSize: 24, fontWeight: 600, boxShadow: "0 10px 30px rgba(0,0,0,0.4)", opacity: interpolate(t, [0, 0.1, 0.85, 1], [0, 1, 1, 0]) }}>
            {sig.kind === "wrong" && <X size={24} color={c.wrong} strokeWidth={3} />}
            {sig.kind === "article" && (
              <span style={{ background: articles.die.bg, color: articles.die.fg, borderRadius: 999, padding: "3px 10px", fontWeight: 700 }}>die</span>
            )}
            <span lang={sig.kind === "chat" ? undefined : "de"}>{sig.kind === "article" ? "Zeitung" : sig.text}</span>
          </div>
        );
      })}
      <div style={{ position: "absolute", left: CENTRE.x - 230, top: CENTRE.y - 165, width: 460, height: 330, borderRadius: 48, background: c.surface, border: `3px solid ${c.brand}`, boxShadow: `0 0 ${60 + 40 * (pulse - 1) * 30}px rgba(43,122,85,0.35)`, padding: 36, boxSizing: "border-box", opacity: centre, transform: `scale(${(0.85 + 0.15 * centre) * pulse})` }}>
        <div style={{ fontSize: 38, fontWeight: 800, letterSpacing: "-0.02em" }}>{s.centre}</div>
        <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 14 }}>
          {s.ranking.map((t, i) => (
            <Rise key={t} delay={100 + i * 8} y={20}>
              <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 32, fontWeight: 700 }}>
                <span style={{ width: 48, height: 48, borderRadius: "50%", background: c.brandWash, color: c.brandInk, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 26 }}>{i + 1}</span>
                {t}
              </div>
            </Rise>
          ))}
        </div>
      </div>
      {s.outputs.map((label, i) => (
        <Node key={label} x={OUT_X} y={outY(i)} label={label} Icon={OUT_ICONS[i]} delay={140 + i * 5} />
      ))}
      {chips.map(({ start }, i) => (
        <Sfx key={i} at={start + 32} name="tap" volume={0.2} />
      ))}
      <Sfx at={100} name="thud" volume={0.3} />
    </Scene>
  );
}
