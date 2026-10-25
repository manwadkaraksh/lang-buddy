"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Bubble } from "@/components/learn/Bubble";
import { Gloss } from "@/components/learn/GlossaryText";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import { cn } from "@/lib/utils";
import { StepHeader } from "../StepHeader";
import type { StepProps } from "../player-types";

/** Common slips: tap a scene to see what Maya said, the reply, then (a moment later) the fix. */
export function MistakesStep({ step, ctx }: StepProps<"mistakes">) {
  const { dispatch, state, speakerLabel } = ctx;
  const [openIds, setOpenIds] = useState<string[]>([]);

  return (
    <div className="space-y-6">
      <StepHeader eyebrow="Common slips" title={step.title} headingRef={ctx.headingRef}>
        <p className="text-ink-2">Tap a scene to see what went wrong and how to fix it.</p>
      </StepHeader>

      <ul className="space-y-3">
        {step.items.map((item) => {
          const isOpen = openIds.includes(item.id);
          return (
            <li key={item.id} className="rounded-lg border border-line bg-surface">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`${item.id}-detail`}
                onClick={() => {
                  setOpenIds(isOpen ? openIds.filter((id) => id !== item.id) : [...openIds, item.id]);
                  if (!isOpen) dispatch({ type: "explore", stepId: step.id, itemId: item.id });
                }}
                className={cn("flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-5 py-4 text-left", FOCUS_RING)}
              >
                <span className="min-w-0 space-y-1">
                  <span className={cn(LABEL, "block")}>{item.when}</span>
                  <span className="block font-semibold">{item.setup}</span>
                </span>
                <ChevronDown size={18} aria-hidden className={cn("shrink-0 transition-transform duration-200 motion-reduce:transition-none", isOpen && "rotate-180")} />
              </button>
              {isOpen && (
                <div id={`${item.id}-detail`} className="space-y-4 px-5 pb-5">
                  <ul className="space-y-3">
                    <Bubble line={item.said} speaker={speakerLabel(item.said)} side="right" showEnglish={state.showEnglish} showAvatar isMistake />
                    <Bubble line={item.reply} speaker={speakerLabel(item.reply)} side="left" showEnglish={state.showEnglish} showAvatar className="lb-reply" />
                  </ul>
                  <div className="lb-fix space-y-1 rounded-md bg-brand-wash p-4">
                    <p className={LABEL}>The fix</p>
                    <p>
                    <Gloss id={`fix:${item.id}`} text={item.fix} />
                  </p>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
