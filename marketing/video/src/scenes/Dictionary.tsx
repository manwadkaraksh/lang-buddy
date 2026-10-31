import { Search, Volume2 } from "lucide-react";
import { interpolate, useCurrentFrame } from "remotion";
import { scenes } from "../script";
import { light } from "../theme";
import { Browser, Button, CaptionPair, LABEL, PushIn, Rise, Scene, useIn } from "../ui";
import { Sfx } from "../Sfx";

const s = scenes.dictionary;
const e = s.entry;
const TAP_LINK = 74;
const CHAT_IN = 84;
const ROWS_AT = 104;

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const SECTION: React.CSSProperties = { padding: "20px 28px", borderTop: `2px solid ${light.line}` };

/** The Dictionary entry card (components/DictionaryEntryCard.tsx); "See full conjugation" opens the chat with the table. */
export function Dictionary() {
  const frame = useCurrentFrame();
  const typed = s.search.slice(0, Math.floor(interpolate(frame, [4, 20], [0, s.search.length], clamp)));
  const chat = useIn(CHAT_IN, 20);
  const ring = frame >= TAP_LINK && frame < TAP_LINK + 18 ? (frame - TAP_LINK) / 18 : null;
  return (
    <Scene>
      <PushIn duration={s.duration}>
        <CaptionPair lines={s.captions} at={[6, 0]} switchAt={78} size={84} style={{ position: "absolute", left: 110, top: 400, width: 520 }} />
        <Browser width={1180} height={900} style={{ position: "absolute", left: 650, top: 90 }}>
          {/* Dictionary page */}
          <div style={{ position: "absolute", inset: 0, padding: "24px 60px", transform: `translateX(${-chat * 100}%)`, opacity: 1 - chat * 0.6 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12, height: 56, borderRadius: 999, border: `2px solid ${light.brand}`, background: light.surface, padding: "0 22px", fontSize: 24, maxWidth: 680 }}>
              <Search size={24} color={light.ink2} />
              <span lang="de">{typed}</span>
            </div>
            <Rise delay={20} y={30}>
              <div style={{ marginTop: 20, maxWidth: 820, background: light.surface, border: `2px solid ${light.line}`, borderRadius: 28, overflow: "hidden" }}>
                <div style={{ padding: "22px 28px", display: "flex", justifyContent: "space-between" }}>
                  <div>
                    <div style={{ ...LABEL, fontSize: 17 }}>{e.label}</div>
                    <div lang="de" style={{ fontSize: 52, fontWeight: 800, letterSpacing: "-0.03em" }}>{e.lemma}</div>
                    <div style={{ fontSize: 28, fontWeight: 800 }}>{e.english}</div>
                  </div>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 19, fontWeight: 600, alignSelf: "flex-start", color: light.ink2 }}>
                    <Volume2 size={22} /> Listen
                  </span>
                </div>
                <div style={SECTION}>
                  <div style={{ ...LABEL, fontSize: 17 }}>Meanings</div>
                  <div style={{ display: "flex", gap: 14, marginTop: 12 }}>
                    <span style={{ width: 30, height: 30, borderRadius: "50%", border: `2px solid ${light.line}`, fontSize: 15, fontWeight: 600, color: light.ink2, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>1</span>
                    <div style={{ fontSize: 20, lineHeight: 1.4 }}>
                      <b>{e.sense.meaning}</b>
                      <div lang="de">
                        {e.sense.german.split(e.sense.focus)[0]}
                        <b>{e.sense.focus}</b>
                        {e.sense.german.split(e.sense.focus)[1]}
                      </div>
                      <div style={{ fontSize: 17, color: light.ink2 }}>{e.sense.english}</div>
                    </div>
                  </div>
                </div>
                <div style={SECTION}>
                  <div style={{ ...LABEL, fontSize: 17 }}>Forms</div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginTop: 12 }}>
                    {e.forms.map((f) => (
                      <div key={f.label}>
                        <div style={{ fontSize: 16, color: light.ink2 }}>{f.label}</div>
                        <div lang="de" style={{ fontSize: 21, fontWeight: 600 }}>{f.value}</div>
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: 14, display: "inline-block", position: "relative", fontSize: 19, fontWeight: 600, color: light.brandInk, textDecoration: "underline", textUnderlineOffset: 5, background: frame >= TAP_LINK ? light.brandWash : "transparent", borderRadius: 8, padding: "4px 6px", marginLeft: -6 }}>
                    See full conjugation
                    {ring !== null && (
                      <span style={{ position: "absolute", left: "50%", top: "50%", width: 40 + ring * 120, height: 40 + ring * 120, transform: "translate(-50%,-50%)", borderRadius: "50%", border: `5px solid ${light.brand}`, opacity: 0.6 * (1 - ring) }} />
                    )}
                  </div>
                </div>
                <div style={{ ...SECTION, display: "flex", alignItems: "center", gap: 16 }}>
                  <Button filled size={20}>Save to Collection</Button>
                  <span style={{ fontSize: 17, color: light.ink2 }}>Saves the word to your Collection to practice.</span>
                </div>
              </div>
            </Rise>
          </div>
          {/* Ask, opened by the link with the question already sent */}
          <div style={{ position: "absolute", inset: 0, padding: "28px 80px", transform: `translateX(${(1 - chat) * 100}%)`, display: "flex", flexDirection: "column", gap: 18 }}>
            <div style={{ alignSelf: "flex-end", background: light.brand, color: "#fff", borderRadius: 28, borderBottomRightRadius: 8, padding: "14px 22px", fontSize: 22 }}>{s.message}</div>
            <div style={{ alignSelf: "flex-start", width: 640, background: light.surface, border: `2px solid ${light.line}`, borderRadius: 28, borderBottomLeftRadius: 8, padding: "20px 26px" }}>
              <div style={{ ...LABEL, fontSize: 16 }}>Present tense</div>
              <div style={{ marginTop: 10, border: `2px solid ${light.line}`, borderRadius: 16, overflow: "hidden" }}>
                {s.table.map(([p, v], i) => (
                  <div key={p} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", padding: "9px 18px", fontSize: 22, borderTop: i ? `2px solid ${light.line}` : "none", opacity: interpolate(frame, [ROWS_AT + i * 5, ROWS_AT + i * 5 + 6], [0, 1], clamp) }}>
                    <span lang="de" style={{ color: light.ink2 }}>{p}</span>
                    <span lang="de" style={{ fontWeight: 700 }}>{v}</span>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: 18, color: light.ink2, marginTop: 12, opacity: interpolate(frame, [ROWS_AT + 34, ROWS_AT + 42], [0, 1], clamp) }}>
                {s.tip}
              </div>
            </div>
          </div>
        </Browser>
      </PushIn>
      <Sfx at={TAP_LINK} name="click" />
      <Sfx at={CHAT_IN} name="whoosh" volume={0.25} />
      {s.table.map((_, i) => (
        <Sfx key={i} at={ROWS_AT + i * 5} name="tick" volume={0.12} />
      ))}
    </Scene>
  );
}
