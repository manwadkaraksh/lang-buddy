import { Check, RotateCcw, X } from "lucide-react";
import { useCurrentFrame } from "remotion";
import { scenes } from "../script";
import { light } from "../theme";
import { Button, Caption, Card, LABEL, PushIn, Rise, Scene, useIn } from "../ui";
import { Sfx } from "../Sfx";

const s = scenes.practice;
const TAP_PRACTISE = 34;
const QUIZ_IN = 46;
const PICK = 76;

/** Focus next offers a round on the weak topic; the quiz is built from the learner's own mistakes. */
export function Practice() {
  const frame = useCurrentFrame();
  const quiz = useIn(QUIZ_IN);
  const isPicked = frame >= PICK;
  const q = s.question;
  return (
    <Scene>
      <PushIn duration={s.duration}>
        <Caption text={s.caption} delay={6} size={96} style={{ position: "absolute", left: 140, top: 380, width: 720 }} />
        <div style={{ position: "absolute", left: 960, top: 110, width: 820, opacity: 1 - quiz * 0.35, transform: `scale(${1 - quiz * 0.06}) translateY(${-quiz * 30}px)`, transformOrigin: "top center" }}>
          <Rise delay={2}>
            <Card>
              <div style={LABEL}>Focus next</div>
              <div style={{ display: "flex", alignItems: "center", gap: 24, marginTop: 16 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 32, fontWeight: 700 }}>{s.focusTopic}</div>
                  <div style={{ fontSize: 26, color: light.ink2, marginTop: 6, lineHeight: 1.35 }}>{s.focusInsight}</div>
                </div>
                <Button size={26} style={{ position: "relative", background: frame >= TAP_PRACTISE ? light.secondary : "transparent" }}>Practise</Button>
              </div>
            </Card>
          </Rise>
        </div>
        <div style={{ position: "absolute", left: 960, top: 360, width: 820, opacity: quiz, transform: `translateY(${(1 - quiz) * 120}px)` }}>
          <Card style={{ boxShadow: "0 30px 70px rgba(16,17,16,0.14)" }}>
            <div style={LABEL}>Fill in the blank</div>
            <div lang="de" style={{ fontSize: 48, fontWeight: 800, letterSpacing: "-0.02em", marginTop: 12 }}>{q.prompt}</div>
            <div style={{ fontSize: 24, color: light.ink2, marginTop: 4 }}>{q.en}</div>
            <div style={{ display: "flex", gap: 14, marginTop: 24 }}>
              {q.options.map((o) => {
                const isWrong = isPicked && o === q.picked;
                const isRight = isPicked && o === q.right;
                const border = isWrong ? light.wrong : isRight ? light.brand : light.line;
                return (
                  <div key={o} lang="de" style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "16px 0", borderRadius: 999, border: `3px solid ${border}`, fontSize: 30, fontWeight: 700 }}>
                    {o}
                    {isWrong && <X size={28} color={light.wrong} strokeWidth={3} />}
                    {isRight && <Check size={28} color={light.brand} strokeWidth={3} />}
                  </div>
                );
              })}
            </div>
            {isPicked && (
              <Rise delay={PICK + 2} y={16}>
                <div style={{ marginTop: 22, border: `2px solid ${light.line}`, borderRadius: 24, padding: "18px 22px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, fontSize: 30, fontWeight: 800, color: light.wrong }}>
                    <X size={30} strokeWidth={3} /> Falsch
                  </div>
                  <div lang="de" style={{ fontSize: 24, marginTop: 6, lineHeight: 1.35 }}>{q.why}</div>
                </div>
              </Rise>
            )}
          </Card>
          <Rise delay={104} y={20}>
            <div style={{ marginTop: 26, display: "inline-flex", alignItems: "center", gap: 14, background: light.brandWash, color: light.brandInk, borderRadius: 999, padding: "14px 26px", fontSize: 30, fontWeight: 700 }}>
              <RotateCcw size={28} strokeWidth={2.6} /> {s.comeBack}
            </div>
          </Rise>
        </div>
      </PushIn>
      <Sfx at={TAP_PRACTISE} name="click" />
      <Sfx at={PICK} name="tap" />
    </Scene>
  );
}
