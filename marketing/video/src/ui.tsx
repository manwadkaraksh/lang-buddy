import { BookOpen } from "lucide-react";
import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { articles, font, light, type Article, type Palette } from "./theme";

/** A spring from 0 to 1 that starts at `delay` frames. */
export function useIn(delay = 0, damping = 18) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { damping, mass: 0.7 } });
}

/** Fades and lifts its children in at `delay`. */
export function Rise({ delay = 0, y = 40, children, style }: { delay?: number; y?: number; children: React.ReactNode; style?: React.CSSProperties }) {
  const p = useIn(delay);
  return <div style={{ opacity: p, transform: `translateY(${(1 - p) * y}px)`, ...style }}>{children}</div>;
}

/** Slow push-in across a whole scene (1.0 to 1.06). */
export function PushIn({ duration, children }: { duration: number; children: React.ReactNode }) {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [0, duration], [1, 1.06]);
  return <div style={{ position: "absolute", inset: 0, transform: `scale(${s})` }}>{children}</div>;
}

export function Scene({ c = light, children }: { c?: Palette; children: React.ReactNode }) {
  return <div style={{ position: "absolute", inset: 0, background: c.bg, color: c.ink, fontFamily: font, overflow: "hidden" }}>{children}</div>;
}

export function Card({ c = light, children, style }: { c?: Palette; children: React.ReactNode; style?: React.CSSProperties }) {
  return <div style={{ background: c.surface, border: `2px solid ${c.line}`, borderRadius: 40, padding: 36, ...style }}>{children}</div>;
}

/** The article pill: wash background, article colour, article printed inside. */
export function Pill({ article, size = 30 }: { article: Article; size?: number }) {
  const a = articles[article];
  return (
    <span style={{ display: "inline-block", background: a.bg, color: a.fg, fontWeight: 700, fontSize: size, lineHeight: 1, padding: `${size * 0.28}px ${size * 0.55}px`, borderRadius: 999, verticalAlign: "middle" }}>
      {article}
    </span>
  );
}

export function Logo({ size = 96 }: { size?: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: light.brand, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      {/* The app's mark (components/wordmark.tsx): a single smiling curve. */}
      <svg width={size * 0.625} height={size * 0.625} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={1.8} strokeLinecap="round">
        <path d="M7.5 13.5c1.2 2.3 7.8 2.3 9 0" />
      </svg>
    </div>
  );
}

export function Wordmark({ size = 96, color = light.ink }: { size?: number; color?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.3 }}>
      <Logo size={size} />
      <span style={{ fontSize: size * 0.85, fontWeight: 800, letterSpacing: "-0.03em", color }}>langbuddy</span>
    </div>
  );
}

/** A flat phone frame (no real hardware). */
export function Phone({ c = light, width = 520, children, style }: { c?: Palette; width?: number; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ width, height: width * 2.05, borderRadius: 72, background: "#1A1C1B", padding: 14, boxShadow: "0 40px 90px rgba(16,17,16,0.18)", ...style }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 60, background: c.bg, overflow: "hidden", position: "relative" }}>
        <div style={{ position: "absolute", top: 18, left: "50%", width: 120, height: 32, marginLeft: -60, borderRadius: 20, background: "#1A1C1B", zIndex: 5 }} />
        {children}
      </div>
    </div>
  );
}

/** A minimal browser window with the app's top bar (wordmark and the Dictionary button). */
export function Browser({ width, height, children, style }: { width: number; height: number; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <div style={{ width, height, borderRadius: 28, background: light.surface, border: `2px solid ${light.line}`, boxShadow: "0 40px 90px rgba(16,17,16,0.14)", overflow: "hidden", display: "flex", flexDirection: "column", ...style }}>
      <div style={{ height: 48, flexShrink: 0, display: "flex", alignItems: "center", gap: 10, padding: "0 20px", background: light.secondary }}>
        {[0, 1, 2].map((i) => (
          <span key={i} style={{ width: 14, height: 14, borderRadius: "50%", background: "#D5D7D0" }} />
        ))}
        <span style={{ marginLeft: 20, height: 28, flex: 1, maxWidth: 420, borderRadius: 999, background: light.surface }} />
      </div>
      <div style={{ height: 76, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 28px", borderBottom: `2px solid ${light.line}` }}>
        <Wordmark size={40} />
        <span style={{ display: "inline-flex", alignItems: "center", gap: 10, fontSize: 22, fontWeight: 600, border: `2px solid ${light.line}`, borderRadius: 999, padding: "8px 18px" }}>
          <BookOpen size={22} /> Dictionary
        </span>
      </div>
      <div style={{ flex: 1, position: "relative", overflow: "hidden", background: light.bg }}>{children}</div>
    </div>
  );
}

/** Kinetic caption: words spring in one by one. */
export function Caption({ text, delay = 0, size = 84, color = light.ink, style }: { text: string; delay?: number; size?: number; color?: string; style?: React.CSSProperties }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <div style={{ fontSize: size, fontWeight: 800, letterSpacing: "-0.035em", lineHeight: 1.05, color, ...style }}>
      {text.split(" ").map((w, i) => {
        const p = spring({ frame: frame - delay - i * 3, fps, config: { damping: 16, mass: 0.6 } });
        return (
          <span key={i} style={{ display: "inline-block", marginRight: "0.25em", opacity: p, transform: `translateY(${(1 - p) * 0.5}em)` }}>
            {w}
          </span>
        );
      })}
    </div>
  );
}

/** Two captions, the second replacing the first at `switchAt`. */
export function CaptionPair({ lines, at = [6, 0], switchAt, size, color, style }: { lines: readonly string[]; at?: number[]; switchAt: number; size?: number; color?: string; style?: React.CSSProperties }) {
  const frame = useCurrentFrame();
  const first = interpolate(frame, [switchAt - 6, switchAt], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "relative", ...style }}>
      <div style={{ opacity: first }}>
        <Caption text={lines[0]} delay={at[0]} size={size} color={color} />
      </div>
      {frame >= switchAt && (
        <div style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
          <Caption text={lines[1]} delay={switchAt} size={size} color={color} />
        </div>
      )}
    </div>
  );
}

/** A soft green ring where a tap happens. */
export function Tap({ at, x, y }: { at: number; x: number; y: number }) {
  const frame = useCurrentFrame();
  const t = frame - at;
  if (t < 0 || t > 20) return null;
  const r = interpolate(t, [0, 20], [10, 70]);
  const o = interpolate(t, [0, 20], [0.55, 0]);
  return <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: "50%", border: `6px solid ${light.brand}`, opacity: o, pointerEvents: "none", zIndex: 20 }} />;
}

export function Button({ children, filled = false, size = 30, style }: { children: React.ReactNode; filled?: boolean; size?: number; style?: React.CSSProperties }) {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 12, fontSize: size, fontWeight: 700, padding: `${size * 0.55}px ${size * 1.1}px`, borderRadius: 999, background: filled ? light.brand : "transparent", color: filled ? "#fff" : light.ink, border: filled ? "none" : `2px solid ${light.line}`, ...style }}>
      {children}
    </div>
  );
}

export const LABEL: React.CSSProperties = { fontSize: 22, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: light.ink2 };
