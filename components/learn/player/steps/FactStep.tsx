import { RichGloss } from "@/components/learn/GlossaryText";
import { StepHeader } from "../StepHeader";
import type { StepProps } from "../player-types";

/** A short fun fact on its own screen. */
export function FactStep({ step, ctx }: StepProps<"fact">) {
  return (
    <div className="space-y-6">
      <StepHeader eyebrow="Fun fact" title={step.title} headingRef={ctx.headingRef} />
      <div className="rounded-lg bg-brand-wash p-5 text-german"><RichGloss id="text" text={step.text} /></div>
    </div>
  );
}
