import { Check, Mic, Volume2 } from "lucide-react";
import { useCurrentFrame } from "remotion";
import { Avatar } from "../avatar/Avatar";
import { KitchenScene } from "../scene/KitchenScene";
import { scenes } from "../script";
import { light } from "../theme";
import { Browser, CaptionPair, LABEL, PushIn, Rise, Scene } from "../ui";
import { Sfx } from "../Sfx";

const s = scenes.lessons;
const BUBBLE_AT = (i: number) => 14 + i * 18;

/**
 * The real scene step (components/learn/player/steps/DialogueStep.tsx) at desktop width: header and goal,
 * Show English and Play the scene, the moment tabs, the backdrop with the speakers, and the bubbles
 * (Maya on the right in brand wash, everyone else on the left in white).
 */
export function Lessons() {
  const frame = useCurrentFrame();
  // Each speaker keeps the mood of their first line, as in the app.
  const speakers = s.lines.filter((l, i) => s.lines.findIndex((m) => m.who === l.who) === i);
  return (
    <Scene>
      <PushIn duration={s.duration}>
        <CaptionPair lines={s.captions} at={[6, 0]} switchAt={88} size={84} style={{ position: "absolute", left: 110, top: 400, width: 520 }} />
        <Browser width={1180} height={900} style={{ position: "absolute", left: 650, top: 90 }}>
          <div style={{ padding: "26px 40px", display: "flex", flexDirection: "column", gap: 18 }}>
            <div>
              <div style={{ ...LABEL, fontSize: 18 }}>Scene</div>
              <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: "-0.03em", marginTop: 4 }}>{s.title}</div>
              <div style={{ fontSize: 20, color: light.ink2, marginTop: 6 }}>Goal: {s.goal}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 19, fontWeight: 600 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 24, height: 24, borderRadius: 5, background: light.brand, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
                  <Check size={18} color="#fff" strokeWidth={3} />
                </span>
                Show English
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 10, border: `2px solid ${light.line}`, borderRadius: 999, padding: "8px 18px" }}>
                <Volume2 size={20} /> Play the scene
              </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, background: light.secondary, borderRadius: 999, padding: 4 }}>
              {s.tabs.map((t, i) => (
                <div key={i} style={{ textAlign: "center", padding: "9px 0", borderRadius: 999, fontSize: 18, fontWeight: i === 1 ? 800 : 600, color: i === 1 ? light.ink : light.ink2, background: i === 1 ? light.surface : "transparent", boxShadow: i === 1 ? "0 1px 2px rgba(0,0,0,0.08)" : undefined }}>
                  {t}
                </div>
              ))}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "2fr 3fr", gap: 24 }}>
              {/* SceneStage: the backdrop, the place badge and the speakers standing on the floor */}
              <div style={{ position: "relative", aspectRatio: "5 / 3", borderRadius: 28, overflow: "hidden", border: `2px solid ${light.line}`, alignSelf: "start" }}>
                <div className="lb-scene" data-scene="kitchen" data-setting="indoor" data-time="night" style={{ position: "absolute", inset: 0 }}>
                  <svg viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" style={{ display: "block", width: "100%", height: "100%" }}>
                    <KitchenScene />
                    <rect width="400" height="240" style={{ fill: "var(--bd-tint)", opacity: "var(--bd-tint-o)" as unknown as number }} />
                  </svg>
                </div>
                <span style={{ position: "absolute", left: 12, top: 12, background: light.surface, borderRadius: 999, padding: "4px 12px", fontSize: 16, fontWeight: 600 }}>{s.place}</span>
                <div style={{ position: "absolute", left: 0, right: 0, bottom: 6, display: "flex", justifyContent: "space-around" }}>
                  {speakers.map((sp) => {
                    const first = s.lines.findIndex((l) => l.who === sp.who);
                    const mood = frame >= BUBBLE_AT(first) ? sp.mood : "neutral";
                    return <Avatar key={sp.who} who={sp.who} mood={mood} size={110} motion={false} decorative />;
                  })}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {s.lines.map((line, i) => {
                  const isRight = line.who === "maya";
                  return (
                    <Rise key={i} delay={BUBBLE_AT(i)} y={20}>
                      <div style={{ display: "flex", flexDirection: "column", alignItems: isRight ? "flex-end" : "flex-start", gap: 4 }}>
                        <span style={{ fontSize: 15, fontWeight: 600, color: light.ink2 }}>{line.name}</span>
                        <div style={{ maxWidth: 520, borderRadius: 16, padding: "10px 16px", background: isRight ? light.brandWash : light.surface, border: `2px solid ${isRight ? "transparent" : light.line}` }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span lang="de" style={{ fontSize: 21, fontWeight: 600 }}>{line.de}</span>
                            <Volume2 size={20} color={light.ink2} />
                            <Mic size={20} color={light.ink2} />
                          </div>
                          <div style={{ fontSize: 16, color: light.ink2 }}>{line.en}</div>
                        </div>
                      </div>
                    </Rise>
                  );
                })}
              </div>
            </div>
          </div>
        </Browser>
      </PushIn>
      {s.lines.map((_, i) => (
        <Sfx key={i} at={BUBBLE_AT(i)} name="pop" volume={0.22} />
      ))}
    </Scene>
  );
}
