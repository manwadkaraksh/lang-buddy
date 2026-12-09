"use client";

import { useEffect, useRef } from "react";
import { Check, Square, Volume2 } from "lucide-react";
import { isAvatarWho } from "@/components/learn/avatar/avatar-types";
import { Gloss } from "@/components/learn/GlossaryText";
import { Bubble } from "@/components/learn/Bubble";
import { SceneStage, type StageSpeaker } from "@/components/learn/SceneStage";
import { WrittenText } from "@/components/learn/WrittenText";
import { German } from "@/components/learn/German";
import { FOCUS_RING } from "@/components/learn/styles";
import { Button } from "@/components/ui/button";
import { speakAll, stopSpeaking, useSceneSpeaking } from "@/hooks/use-speak";
import { speakerOfLine } from "@/lib/audio/speaker";
import type { Line } from "@/lib/content/schema";
import { voicedParts, writtenSpeakers } from "@/lib/content/written";
import { cn } from "@/lib/utils";
import { StepHeader } from "../StepHeader";
import { stepHint } from "../player-copy";
import type { StepProps } from "../player-types";

/** The story scene: moment tabs, chat bubbles that pop in one after another, any letter, email, form or message shown in its real shape, and the phrases collected so far. */
export function DialogueStep({ step, ctx }: StepProps<"dialogue">) {
  const { lesson, state, dispatch, speakerLabel } = ctx;
  const index = Math.min(state.momentIndex[step.id] ?? 0, step.moments.length - 1);
  const moment = step.moments[index];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const isSceneSpeaking = useSceneSpeaking();

  // Changing moment or leaving the step ends any audio, so a voice never carries on over a different scene.
  useEffect(() => stopSpeaking, [moment.id]);

  // Opening a moment counts as hearing it, which collects its phrases.
  useEffect(() => {
    dispatch({ type: "explore", stepId: step.id, itemId: moment.id });
  }, [dispatch, step.id, moment.id]);

  const seen = state.explored[step.id] ?? [];
  const collected = new Set(step.moments.filter((m) => seen.includes(m.id)).flatMap((m) => m.collects));
  const chipIds = [...new Set(step.moments.flatMap((m) => m.collects))];
  // Each speaker shows the mood of their first line and reacts when that bubble pops in (the bubbles are 0.6s apart).
  const speakers: StageSpeaker[] = [];
  const nameOf = (who: string, name?: string) => speakerLabel({ who, name } as Line);
  // The writer of a letter or form, and the people in a chat, stand on the stage too.
  const writers = moment.written ? writtenSpeakers(moment.written) : [];
  moment.lines.forEach((line, i) => {
    if (isAvatarWho(line.who) && !speakers.some((s) => s.who === line.who)) speakers.push({ who: line.who, mood: line.mood, delay: i * 0.6 });
    else if (line.who === "extra" && !speakers.some((s) => s.who === "extra" && s.name === line.name)) {
      speakers.push({ who: "extra", name: line.name, look: line.look, mood: line.mood, delay: i * 0.6 });
    }
  });
  writers.forEach((writer) => {
    const delay = moment.writtenFirst ? 0 : moment.lines.length * 0.6;
    if (isAvatarWho(writer.who) && !speakers.some((s) => s.who === writer.who)) speakers.push({ who: writer.who, mood: "neutral", delay });
    else if (writer.who === "extra" && !speakers.some((s) => s.who === "extra" && s.name === writer.name)) speakers.push({ who: "extra", name: writer.name, look: writer.look, mood: "neutral", delay });
  });
  const isLast = index === step.moments.length - 1;
  const spoken = moment.lines.filter((line) => !line.mistake).map((line) => ({ text: line.de, ...speakerOfLine(line) }));
  const read = moment.written ? voicedParts(moment.written).map((part) => ({ text: part.text, ...part.speaker })) : [];
  const sceneAudio = moment.writtenFirst ? [...read, ...spoken] : [...spoken, ...read];

  function selectMoment(next: number) {
    dispatch({ type: "setMoment", stepId: step.id, index: next });
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="space-y-6">
      <StepHeader eyebrow="Scene" title={step.title} headingRef={ctx.headingRef} hint={stepHint(ctx.lesson, step)}>
        <p className="text-ink-2">Goal: {lesson.goal}</p>
      </StepHeader>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={state.showEnglish}
            onChange={() => dispatch({ type: "toggleEnglish" })}
            className="size-5 accent-brand"
          />
          Show English
        </label>
        {/* Reads the whole scene, each person in their own voice. The text stays on screen, so this is optional. */}
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11"
          onClick={() => (isSceneSpeaking ? stopSpeaking() : void speakAll(sceneAudio))}
        >
          {isSceneSpeaking ? <Square aria-hidden className="fill-current" /> : <Volume2 aria-hidden />}
          {isSceneSpeaking ? "Stop the scene" : "Play the scene"}
        </Button>
      </div>

      <div role="tablist" aria-label="Moments of the scene" className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-secondary p-1">
        {step.moments.map((m, i) => (
          <button
            key={m.id}
            ref={(element) => {
              tabRefs.current[i] = element;
            }}
            type="button"
            role="tab"
            id={`${step.id}-tab-${i}`}
            aria-selected={i === index}
            aria-controls={`${step.id}-panel`}
            tabIndex={i === index ? 0 : -1}
            onClick={() => dispatch({ type: "setMoment", stepId: step.id, index: i })}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight") selectMoment((i + 1) % step.moments.length);
              else if (event.key === "ArrowLeft") selectMoment((i - 1 + step.moments.length) % step.moments.length);
            }}
            className={cn(
              "min-h-11 rounded-full px-2 py-2 text-sm transition-colors duration-200 motion-reduce:transition-none",
              FOCUS_RING,
              i === index ? "bg-surface font-extrabold shadow-sm" : "font-semibold text-ink-2 hover:bg-surface/50",
            )}
          >
            {m.place.split(" · ")[0]}
          </button>
        ))}
      </div>

      <div
        key={moment.id}
        role="tabpanel"
        id={`${step.id}-panel`}
        aria-labelledby={`${step.id}-tab-${index}`}
        className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
      >
        <SceneStage scene={moment.scene} time={moment.time} place={moment.place} speakers={speakers} />

        <div className={cn("flex min-w-0 gap-4", moment.writtenFirst ? "flex-col-reverse" : "flex-col")}>
        {moment.lines.length > 0 && (
        <ol className="space-y-4">
          {moment.lines.map((line, i) => (
            <Bubble
              key={line.id}
              line={line}
              speaker={speakerLabel(line)}
              side={line.who === ctx.cast.lead ? "right" : "left"}
              showEnglish={state.showEnglish}
              className="lb-bubble"
              style={{ "--i": i } as React.CSSProperties}
            />
          ))}
        </ol>
        )}
        {/* A letter, email, form or message is shown as itself, after the lines that lead up to it. */}
        {moment.written && (
          <WrittenText
            written={moment.written}
            showEnglish={state.showEnglish}
            nameOf={nameOf}
            lead={ctx.cast.lead}
            className="lb-bubble"
            style={{ "--i": moment.writtenFirst ? 0 : moment.lines.length } as React.CSSProperties}
          />
        )}
        </div>
      </div>

      {isLast && step.caption && <p className="rounded-md bg-brand-wash p-4 font-semibold"><Gloss id="caption" text={step.caption} /></p>}

      {chipIds.length > 0 && (
        <section aria-label="Phrases collected" className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-4">
          <p className="mr-2 text-sm font-bold">Phrases collected</p>
          {chipIds.map((wordId) => {
            const word = lesson.words.find((w) => w.id === wordId);
            const isCollected = collected.has(wordId);
            return isCollected ? (
              <span key={wordId} className="inline-flex min-h-8 items-center gap-1 rounded-full bg-brand-wash px-3 text-sm font-semibold text-brand-ink">
                <Check size={14} aria-hidden />
                <German>{word?.de ?? wordId}</German>
              </span>
            ) : (
              <span key={wordId} className="inline-flex min-h-8 items-center rounded-full border border-dashed border-line px-3 text-sm text-ink-2">
                <span aria-hidden>? ? ?</span>
                <span className="sr-only">Not collected yet</span>
              </span>
            );
          })}
        </section>
      )}
    </div>
  );
}
