import { Avatar } from "../avatar/Avatar";
import { scenes } from "../script";
import { light } from "../theme";
import { Caption, Rise, Scene, useIn, Wordmark } from "../ui";
import { Sfx } from "../Sfx";

const s = scenes.meet;
const CAST_AT = 34;

/** The wordmark, the promise, and the cast learners meet in the lessons. */
export function Meet() {
  const p = useIn(2, 12);
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 40 }}>
        <div style={{ transform: `scale(${0.6 + 0.4 * p})`, opacity: p }}>
          <Wordmark size={100} />
        </div>
        <Caption text={s.title} delay={12} size={92} style={{ textAlign: "center" }} />
        <div style={{ display: "flex", gap: 44, marginTop: 12 }}>
          {s.cast.map((c, i) => (
            <CastMember key={c.who} who={c.who} name={c.name} delay={CAST_AT + i * 5} />
          ))}
        </div>
        <Rise delay={CAST_AT + 30}>
          <div style={{ fontSize: 36, color: light.ink2, fontWeight: 500 }}>{s.sub}</div>
        </Rise>
      </div>
      <Sfx at={2} name="thud" volume={0.3} />
      {s.cast.map((c, i) => (
        <Sfx key={c.who} at={CAST_AT + i * 5} name="pop" volume={0.18} />
      ))}
    </Scene>
  );
}

function CastMember({ who, name, delay }: { who: (typeof s.cast)[number]["who"]; name: string; delay: number }) {
  const p = useIn(delay, 11);
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 12, opacity: Math.min(1, p * 1.5), transform: `translateY(${(1 - p) * 50}px) scale(${0.7 + 0.3 * p})` }}>
      <Avatar who={who} mood="happy" size={150} motion={false} decorative />
      <span style={{ fontSize: 26, fontWeight: 700 }}>{name}</span>
    </div>
  );
}
