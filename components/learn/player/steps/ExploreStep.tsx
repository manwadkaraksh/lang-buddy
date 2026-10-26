"use client";

import type { ComponentType } from "react";
import { Gloss } from "@/components/learn/GlossaryText";
import { LABEL } from "@/components/learn/styles";
import { StepHeader } from "../StepHeader";
import { stepHint } from "../player-copy";
import { EXPLORE_WIDGETS, WIDGETS_WITH_OWN_FACT, type ExploreBodyData, type WidgetProps } from "../explore-widgets";
import type { StepProps } from "../player-types";

/** Tap-to-reveal content: a generic items list, a table, a time slider or a map, picked by the data. */
export function ExploreStep({ step, ctx }: StepProps<"explore">) {
  const Widget = EXPLORE_WIDGETS[step.body.widget] as ComponentType<WidgetProps<ExploreBodyData["widget"]>>;
  const ownsFact = WIDGETS_WITH_OWN_FACT.includes(step.body.widget);
  return (
    <div className="space-y-6">
      <StepHeader eyebrow="The language" title={step.title} headingRef={ctx.headingRef} hint={stepHint(ctx.lesson, step)}>
        {step.intro && (
          <p className="text-ink-2">
            <Gloss id="intro" text={step.intro} />
          </p>
        )}
      </StepHeader>
      <Widget body={step.body} stepId={step.id} ctx={ctx} fact={ownsFact ? step.fact : undefined} />
      {step.fact && !ownsFact && (
        <aside className="space-y-1 rounded-md bg-brand-wash p-4">
          <p className={LABEL}>Good to know</p>
          <p>
            <Gloss id="fact" text={step.fact} />
          </p>
        </aside>
      )}
    </div>
  );
}
