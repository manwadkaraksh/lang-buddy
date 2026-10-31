import { ArrowRight, BookOpen, PenLine } from "lucide-react";
import { useCurrentFrame } from "remotion";
import { scenes } from "../script";
import { light } from "../theme";
import { Browser, CaptionPair, PushIn, Scene, useIn } from "../ui";
import { Sfx } from "../Sfx";

const s = scenes.notes;
// Sticky-note colours from app/globals.css (light mode).
const STICKY = { bg: "hsl(47 100% 91%)", border: "hsl(45 62% 76%)", tagBg: "hsl(46 89% 80%)", tagText: "hsl(40 100% 18%)" };
const DROP = 22;
const OPEN_AT = 58;
const QUIZ_AT = 84;

type Note = { title: string; preview: string; topic: string; date: string };

/**
 * Collection → Notes (components/NoteCard.tsx): the note saved from the tutor drops in first as a sticky note,
 * then a curated note opens (components/NoteDialog.tsx) with Quiz me in its footer.
 */
export function Notes() {
  const frame = useCurrentFrame();
  const drop = useIn(DROP, 13);
  const dialog = useIn(OPEN_AT + 4, 18);
  const quiz = useIn(QUIZ_AT, 14);
  return (
    <Scene>
      <PushIn duration={s.duration}>
        <CaptionPair lines={s.captions} at={[6, 0]} switchAt={70} size={80} style={{ position: "absolute", left: 110, top: 380, width: 520 }} />
        <Browser width={1180} height={900} style={{ position: "absolute", left: 650, top: 90 }}>
          <div style={{ padding: "24px 40px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: "-0.03em" }}>Collection</div>
              <div style={{ display: "flex", background: light.secondary, borderRadius: 999, padding: 4, fontSize: 19, fontWeight: 700 }}>
                <span style={{ padding: "8px 26px", color: light.ink2 }}>Words</span>
                <span style={{ padding: "8px 26px", background: light.surface, borderRadius: 999, boxShadow: "0 1px 2px rgba(0,0,0,0.08)" }}>Notes</span>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, marginTop: 24 }}>
              <div style={{ opacity: drop, transform: `translateY(${(1 - drop) * -120}px) rotate(${(1 - drop) * -4}deg)` }}>
                <NoteCard note={s.personal} isPersonal />
              </div>
              {s.curated.map((n, i) => (
                <NoteCard key={n.title} note={n} isActive={i === 0 && frame >= OPEN_AT} />
              ))}
            </div>
          </div>
          <NoteDialogView open={dialog} quiz={quiz} />
        </Browser>
      </PushIn>
      <Sfx at={DROP} name="thud" volume={0.25} />
      <Sfx at={OPEN_AT} name="click" />
      <Sfx at={QUIZ_AT} name="pop" volume={0.3} />
    </Scene>
  );
}

function NoteCard({ note, isPersonal = false, isActive = false }: { note: Note; isPersonal?: boolean; isActive?: boolean }) {
  return (
    <div style={{ position: "relative", height: 300, boxSizing: "border-box", borderRadius: 28, padding: "22px 26px", background: isPersonal ? STICKY.bg : light.surface, border: `2px solid ${isActive ? light.brand : isPersonal ? STICKY.border : light.line}`, overflow: "hidden" }}>
      {isPersonal && <div style={{ position: "absolute", right: 0, top: 0, width: 32, height: 32, background: `linear-gradient(225deg, ${light.bg} 50%, ${STICKY.border} 50%)` }} />}
      <div style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 16, color: light.ink2 }}>
        <Tag isPersonal={isPersonal} />
        <span>{note.date}</span>
        <span>· {note.topic}</span>
      </div>
      <div style={{ fontSize: 26, fontWeight: 800, marginTop: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{note.title}</div>
      <div style={{ fontSize: 19, color: light.ink2, marginTop: 8, lineHeight: 1.45, display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{note.preview}</div>
    </div>
  );
}

function Tag({ isPersonal, label }: { isPersonal: boolean; label?: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, borderRadius: 999, padding: "4px 12px", fontWeight: 700, background: isPersonal ? STICKY.tagBg : light.brandWash, color: isPersonal ? STICKY.tagText : light.brandInk }}>
      {isPersonal ? <PenLine size={16} /> : <BookOpen size={16} />}
      {label ?? (isPersonal ? "Personal" : "Curated")}
    </span>
  );
}

function NoteDialogView({ open, quiz }: { open: number; quiz: number }) {
  const n = s.curated[0];
  const line = `2px solid ${light.line}`;
  return (
    <>
      <div style={{ position: "absolute", inset: 0, background: "rgba(16,17,16,0.35)", opacity: open }} />
      <div style={{ position: "absolute", left: 150, right: 150, top: 70, background: light.surface, borderRadius: 28, boxShadow: "0 30px 80px rgba(16,17,16,0.3)", opacity: open, transform: `scale(${0.92 + 0.08 * open})`, display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 24px", borderBottom: line, fontSize: 16, color: light.ink2 }}>
          <Tag isPersonal={false} label="Curated by Lang Buddy" />
          <span style={{ fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase" }}>{n.topic}</span>
        </div>
        <div style={{ padding: "22px 32px 28px" }}>
          <div style={{ fontSize: 34, fontWeight: 800, letterSpacing: "-0.02em" }}>{n.title}</div>
          <div style={{ fontSize: 21, marginTop: 10, lineHeight: 1.45 }}>{n.preview}</div>
          <div style={{ marginTop: 18, border: line, borderRadius: 16, overflow: "hidden", fontSize: 20 }}>
            {s.dialogTable.map((row, i) => (
              <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr 1.6fr", padding: "8px 16px", borderTop: i ? line : "none", fontWeight: i === 0 ? 700 : 400, background: i === 0 ? light.secondary : "transparent" }}>
                {row.map((c, j) => (
                  <span key={j} lang={i > 0 && j > 0 ? "de" : undefined}>{c}</span>
                ))}
              </div>
            ))}
          </div>
        </div>
        <div style={{ padding: "14px 24px", borderTop: line, display: "flex", justifyContent: "flex-end" }}>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 10, border: `2px solid ${quiz > 0.05 ? light.brand : light.line}`, borderRadius: 999, padding: "10px 24px", fontSize: 22, fontWeight: 700, boxShadow: `0 0 0 ${8 * quiz}px rgba(43,122,85,${0.18 * quiz})` }}>
            Quiz me <ArrowRight size={22} />
          </span>
        </div>
      </div>
    </>
  );
}
