import { ArrowUp, Bookmark, Check } from "lucide-react";
import { interpolate, useCurrentFrame } from "remotion";
import { scenes } from "../script";
import { light } from "../theme";
import { Button, CaptionPair, LABEL, Phone, Pill, PushIn, Scene, useIn } from "../ui";
import { Sfx } from "../Sfx";

const s = scenes.ask;
const TAP_WORD = 72;
const TAP_SAVE = 100;

/** The hook sentence goes to the tutor; the reply explains it; one tap saves a word with its article. */
export function Ask() {
  const frame = useCurrentFrame();
  const sheet = useIn(TAP_WORD + 4, 20);
  const toast = useIn(TAP_SAVE + 6);
  const isSaved = frame >= TAP_SAVE;
  // The reply streams in, one line after the other.
  const streamed = interpolate(frame, [26, 70], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ring = frame >= TAP_WORD && frame < TAP_WORD + 20 ? interpolate(frame - TAP_WORD, [0, 20], [0, 1]) : null;
  return (
    <Scene>
      <PushIn duration={s.duration}>
        <CaptionPair lines={s.captions} at={[8, 0]} switchAt={68} size={96} style={{ position: "absolute", left: 140, top: 400, width: 760 }} />
        <Phone width={440} style={{ position: "absolute", left: 1000, top: 80 }}>
          <div style={{ padding: "84px 24px 0", display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-0.02em" }}>Ask</div>
            <div style={{ alignSelf: "flex-end", maxWidth: 320, background: light.brand, color: "#fff", borderRadius: 28, borderBottomRightRadius: 8, padding: "14px 18px", fontSize: 22, lineHeight: 1.3, opacity: useIn(4) }}>
              <span lang="de">{s.question}</span>
            </div>
            <div style={{ background: light.surface, border: `2px solid ${light.line}`, borderRadius: 28, borderBottomLeftRadius: 8, padding: "18px 20px", fontSize: 22, lineHeight: 1.4, opacity: frame >= 22 ? 1 : 0 }}>
              {s.reply.map((r, i) => (
                <p key={i} style={{ margin: i ? "12px 0 0" : 0, opacity: interpolate(streamed, [i * 0.5, i * 0.5 + 0.5], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
                  {i === 1 ? (
                    <b lang="de">
                      das{" "}
                      <span style={{ position: "relative", borderBottom: `3px ${isSaved ? "solid" : "dotted"} ${light.brandInk}` }}>
                        Buch
                        {ring !== null && (
                          <span style={{ position: "absolute", left: "50%", top: "50%", width: 40 + ring * 80, height: 40 + ring * 80, transform: "translate(-50%,-50%)", borderRadius: "50%", border: `5px solid ${light.brand}`, opacity: 0.6 * (1 - ring) }} />
                        )}
                      </span>
                    </b>
                  ) : (
                    <b lang="de">{r.bold}</b>
                  )}
                  {r.rest}
                </p>
              ))}
            </div>
          </div>
          {/* Composer pinned to the bottom */}
          <div style={{ position: "absolute", left: 20, right: 20, bottom: 28, height: 64, borderRadius: 999, border: `2px solid ${light.line}`, background: light.surface, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8 }}>
            <div style={{ width: 48, height: 48, borderRadius: "50%", background: light.brand, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <ArrowUp color="#fff" size={26} strokeWidth={2.6} />
            </div>
          </div>
          {/* Word card as a bottom sheet */}
          <div style={{ position: "absolute", inset: 0, background: "rgba(16,17,16,0.25)", opacity: sheet * 0.9 }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, transform: `translateY(${(1 - sheet) * 110}%)`, background: light.surface, borderTopLeftRadius: 40, borderTopRightRadius: 40, padding: "18px 30px 40px", boxShadow: "0 -20px 50px rgba(16,17,16,0.18)" }}>
            <div style={{ width: 60, height: 6, borderRadius: 3, background: light.line, margin: "0 auto 22px" }} />
            <div style={LABEL}>{s.word.label}</div>
            <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10 }}>
              <Pill article={s.word.article} size={30} />
              <span lang="de" style={{ fontSize: 52, fontWeight: 800, letterSpacing: "-0.03em" }}>{s.word.de}</span>
            </div>
            <div lang="de" style={{ fontSize: 24, color: light.ink2, marginTop: 6 }}>Plural: {s.word.plural}</div>
            <div style={{ fontSize: 32, fontWeight: 800, marginTop: 14 }}>{s.word.en}</div>
            <Button filled size={26} style={{ marginTop: 26, width: "100%", justifyContent: "center", boxSizing: "border-box", position: "relative" }}>
              {isSaved ? <Check size={28} strokeWidth={3} /> : <Bookmark size={26} />}
              {isSaved ? "Saved" : "Save to Collection"}
              {frame >= TAP_SAVE && frame < TAP_SAVE + 20 && (
                <span style={{ position: "absolute", left: "50%", top: "50%", width: 60 + (frame - TAP_SAVE) * 6, height: 60 + (frame - TAP_SAVE) * 6, transform: "translate(-50%,-50%)", borderRadius: "50%", border: "5px solid #fff", opacity: 0.5 * (1 - (frame - TAP_SAVE) / 20) }} />
              )}
            </Button>
          </div>
        </Phone>
        {/* Toast, floating beside the phone */}
        <div style={{ position: "absolute", left: 140, top: 700, width: 760, display: "flex", justifyContent: "flex-start", opacity: toast, transform: `translateY(${(1 - toast) * -30}px)` }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, background: light.ink, color: "#fff", borderRadius: 999, padding: "16px 26px", fontSize: 24, fontWeight: 600, boxShadow: "0 20px 40px rgba(16,17,16,0.25)" }}>
            <Check size={26} strokeWidth={3} /> {s.saved}
            <span style={{ textDecoration: "underline", fontWeight: 700 }}>Undo</span>
          </div>
        </div>
      </PushIn>
      <Sfx at={4} name="click" />
      <Sfx at={22} name="pop" volume={0.2} />
      <Sfx at={TAP_WORD} name="tap" />
      <Sfx at={TAP_SAVE} name="pop" />
    </Scene>
  );
}
