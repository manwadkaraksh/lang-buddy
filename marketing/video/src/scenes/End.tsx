import { ArrowRight } from "lucide-react";
import { scenes, URL } from "../script";
import { light } from "../theme";
import { Button, Caption, Rise, Scene, useIn, Wordmark } from "../ui";
import { Sfx } from "../Sfx";

const s = scenes.end;

/** The pitch, the wordmark and one green button. */
export function End() {
  const p = useIn(2, 12);
  return (
    <Scene>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 48, padding: "0 160px", textAlign: "center" }}>
        <div style={{ opacity: p, transform: `scale(${0.7 + 0.3 * p})` }}>
          <Wordmark size={100} />
        </div>
        <Caption text={s.pitch} delay={12} size={104} style={{ maxWidth: 1500 }} />
        <Rise delay={36}>
          <div style={{ fontSize: 40, color: light.ink2, fontWeight: 500 }}>{s.sub}</div>
        </Rise>
        <Rise delay={50}>
          <div style={{ display: "flex", alignItems: "center", gap: 32 }}>
            <Button filled size={38}>
              {s.cta} <ArrowRight size={38} strokeWidth={2.6} />
            </Button>
            <span style={{ fontSize: 38, fontWeight: 700, color: light.brandInk }}>{URL}</span>
          </div>
        </Rise>
      </div>
      <Sfx at={2} name="thud" volume={0.3} />
    </Scene>
  );
}
