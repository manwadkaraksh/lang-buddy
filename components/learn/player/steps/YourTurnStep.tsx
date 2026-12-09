"use client";

import { useId, useState } from "react";
import { Lightbulb } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { ListenButton, PAIRED_ICON_WIDTH } from "@/components/ListenButton";
import { SayItButton, SayItPanel } from "@/components/SayIt";
import { German } from "@/components/learn/German";
import { RichGloss } from "@/components/learn/GlossaryText";
import { PhotoHotspots } from "@/components/learn/PhotoHotspots";
import { WrittenText } from "@/components/learn/WrittenText";
import { LABEL } from "@/components/learn/styles";
import { Button } from "@/components/ui/button";
import { useSayIt } from "@/hooks/use-say-it";
import { lessonIdFromItemId } from "@/lib/content/lesson-id";
import { getPicture } from "@/lib/content/pictures";
import type { Line } from "@/lib/content/schema";
import { countWords, splitArticle, wordTargetText } from "@/lib/content/your-turn";
import { StepHeader } from "../StepHeader";
import { skillLabel, stepHint } from "../player-copy";
import type { StepProps } from "../player-types";

/** One sentence of the model answer, with Listen and Say it (beta), like the finished sentence of a walkthrough. */
function ModelSentence({ de, en, who, stepId, showEnglish }: { de: string; en?: string; who: string; stepId: string; showEnglish: boolean }) {
  const sayIt = useSayIt(de, lessonIdFromItemId(stepId));
  return (
    <li className="space-y-1">
      <div className="flex items-start gap-1">
        <German className="min-w-0 flex-1 pt-2 text-german" tappable>
          {de}
        </German>
        <ListenButton request={{ text: de, who }} label={de} className={PAIRED_ICON_WIDTH} />
        <SayItButton sayIt={sayIt} label={de} className={PAIRED_ICON_WIDTH} />
      </div>
      {showEnglish && en && <p className="text-sm text-ink-2">{en}</p>}
      <SayItPanel sayIt={sayIt} text={de} />
    </li>
  );
}

/**
 * Schreiben, Sprechen or Bild beschreiben: the task, its points and some useful words, a photo with spots to tap for Bild
 * beschreiben, then a model answer on request. Self-checked: what the learner types stays in this component, is never sent,
 * scored or saved, and is gone when they leave the step.
 */
export function YourTurnStep({ step, ctx }: StepProps<"yourTurn">) {
  const { state, dispatch, announce } = ctx;
  const [draft, setDraft] = useState("");
  const [isModelShown, setIsModelShown] = useState(false);
  const draftId = useId();
  const picture = step.picture ? getPicture(step.picture.id) : null;
  const words = countWords(draft);

  return (
    <div className="space-y-6">
      <StepHeader eyebrow={skillLabel(step.skill, step.part)} eyebrowLang="de" title={step.title} headingRef={ctx.headingRef} hint={stepHint(ctx.lesson, step)} />

      {step.picture && picture && (
        <PhotoHotspots
          picture={picture}
          spots={step.picture.spots}
          seen={state.explored[step.id] ?? []}
          onOpen={(spotId) => dispatch({ type: "explore", stepId: step.id, itemId: spotId })}
          announce={announce}
        />
      )}

      <section aria-labelledby={`${step.id}-task`} className="space-y-4 rounded-lg border border-line bg-surface p-5">
        <p id={`${step.id}-task`} className={LABEL}>
          Your task
        </p>
        <RichGloss id="task" text={step.task} />
        {step.points.length > 0 && (
          <ul className="list-disc space-y-1 pl-5">
            {step.points.map((point, index) => (
              <li key={index}>
                <RichGloss id={`point:${index}`} text={point} />
              </li>
            ))}
          </ul>
        )}
        {step.words.length > 0 && (
          <div className="space-y-2">
            <p className={LABEL}>Useful words</p>
            <ul className="flex flex-wrap gap-2">
              {step.words.map((word) => {
                const { article, rest } = splitArticle(word);
                return (
                  <li key={word} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1">
                    {article && <ArticlePill article={article} />}
                    <German>{rest}</German>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </section>

      {step.skill === "schreiben" && (
        <div className="space-y-2">
          <label htmlFor={draftId} className="block font-semibold">
            Your answer
          </label>
          <p id={`${draftId}-note`} className="text-sm text-ink-2">
            Only you see this. It isn&apos;t saved or sent anywhere.
          </p>
          <textarea
            id={draftId}
            lang="de"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            rows={6}
            aria-describedby={`${draftId}-note ${draftId}-count`}
            spellCheck={false}
            className="w-full rounded-md border border-input bg-surface p-4 text-base focus-visible:border-ring focus-visible:outline-none"
          />
          <p id={`${draftId}-count`} className="text-sm text-ink-2">
            {wordTargetText(words, step.wordTarget)}
          </p>
        </div>
      )}

      {step.tip && (
        <aside className="flex gap-3 rounded-md bg-brand-wash p-4">
          <Lightbulb size={18} aria-hidden className="mt-0.5 shrink-0 text-brand-ink" />
          <div className="space-y-1">
            <p className={LABEL}>Tip</p>
            <RichGloss id="tip" text={step.tip} />
          </div>
        </aside>
      )}

      {isModelShown && step.model.written ? (
        <section aria-labelledby={`${step.id}-model`} className="space-y-3 lb-reply">
          <p id={`${step.id}-model`} className={LABEL}>
            A model answer
          </p>
          <WrittenText written={step.model.written} showEnglish={state.showEnglish} nameOf={(who, name) => ctx.speakerLabel({ who, name } as Line)} lead={ctx.cast.lead} canListen />
          <p className="text-sm text-ink-2">Yours can be different and still be right. Check that you covered every point.</p>
        </section>
      ) : isModelShown ? (
        <section aria-labelledby={`${step.id}-model`} className="space-y-3 rounded-lg border border-line bg-surface p-5 lb-reply">
          <p id={`${step.id}-model`} className={LABEL}>
            A model answer
          </p>
          <ul className="space-y-3">
            {step.model.lines.map((line, index) => (
              <ModelSentence key={index} de={line.de} en={line.en} who={step.model.who} stepId={step.id} showEnglish={state.showEnglish} />
            ))}
          </ul>
          <p className="text-sm text-ink-2">Yours can be different and still be right. Check that you covered every point.</p>
        </section>
      ) : (
        <Button type="button" variant="outline" className="min-h-11" onClick={() => setIsModelShown(true)}>
          Show a model answer
        </Button>
      )}
    </div>
  );
}
