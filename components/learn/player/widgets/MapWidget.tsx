"use client";

import { useState } from "react";
import { Check, Sparkles } from "lucide-react";
import { ListenButton } from "@/components/ListenButton";
import { Gloss } from "@/components/learn/GlossaryText";
import { Bubble } from "@/components/learn/Bubble";
import { German } from "@/components/learn/German";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import { cn } from "@/lib/utils";
import type { WidgetProps } from "../explore-widgets";
import { CountryLabels, GermanyMap } from "./GermanyMap";

// Four region colours, used in turn. The printed name under each pin carries the meaning; colour only helps.
const PIN_COLOURS = ["bg-pin-1", "bg-pin-2", "bg-pin-3", "bg-pin-4"];

/**
 * A stylised map with tappable pins. Each pin shows the local hello, a detail and who says it. Side by side from tablet
 * width (the map, then the place), stacked on a phone. Not to scale.
 */
export function MapWidget({ body, stepId, ctx, fact }: WidgetProps<"map">) {
  const { dispatch, state, speakerLabel } = ctx;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = body.pins.find((pin) => pin.id === selectedId);
  const seen = state.explored[stepId] ?? [];

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
      <div
        // The map keeps its shape and never grows taller than 40% of a phone screen (52% from tablet width), so the place card stays in reach.
        style={{ maxWidth: "min(100%, calc(min(26rem, var(--map-height)) * 0.909))" }}
        className="relative mx-auto aspect-[100/110] w-full overflow-hidden rounded-lg border border-line bg-secondary/40 [--map-height:40dvh] md:[--map-height:52dvh]"
      >
        <GermanyMap />
        <CountryLabels />
        {body.pins.map((pin, index) => {
          const isSelected = pin.id === selectedId;
          const isSeen = seen.includes(pin.id);
          return (
            <button
              key={pin.id}
              type="button"
              aria-pressed={isSelected}
              aria-label={`${pin.label}, ${pin.places}${isSeen ? ", opened" : ""}`}
              onClick={() => {
                setSelectedId(pin.id);
                dispatch({ type: "explore", stepId, itemId: pin.id });
              }}
              style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
              className={cn("group absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-[1.35rem] flex-col items-center rounded-md", FOCUS_RING)}
            >
              <span
                aria-hidden
                className={cn(
                  "relative grid size-6 place-items-center rounded-full border-2 border-surface shadow-md transition-transform duration-200 motion-reduce:transition-none",
                  PIN_COLOURS[index % PIN_COLOURS.length],
                  isSelected ? "scale-125 ring-4 ring-ink/30" : "group-hover:scale-110",
                )}
              >
                {isSeen && (
                  <span className="absolute -right-2 -top-2 grid size-4 place-items-center rounded-full bg-surface text-brand-ink shadow">
                    <Check size={11} strokeWidth={3} />
                  </span>
                )}
              </span>
              <span aria-hidden className="mt-1 whitespace-nowrap rounded-full bg-surface px-2 py-0.5 text-xs font-bold shadow-sm">
                {pin.label}
              </span>
            </button>
          );
        })}
        <p className="absolute bottom-2 right-3 text-xs text-ink-2">Not to scale</p>
      </div>

      <div className="space-y-4">
        <section aria-label="About this place" className="space-y-3 rounded-lg border border-line bg-surface p-5">
          {selected ? (
            <div key={selected.id} className="lb-reply space-y-3">
              <p className={LABEL}>
                {selected.label}
                {selected.places !== selected.label && ` · ${selected.places}`}
              </p>
              <p className="flex items-center gap-1 text-title-lg">
                <German tappable>{selected.hello}</German>
                <ListenButton request={{ text: selected.hello }} label={selected.hello} className="text-ink-2" />
              </p>
              <p>
                <Gloss id={`pin:${selected.id}`} text={selected.detail} />
              </p>
              {selected.line && (
                <ul>
                  <Bubble line={selected.line} speaker={speakerLabel(selected.line)} side="left" showEnglish={state.showEnglish} showAvatar />
                </ul>
              )}
            </div>
          ) : (
            <p className="text-ink-2">Tap a pin to hear how people say hello there.</p>
          )}
          <p className="text-sm text-ink-2">
            You&rsquo;ve opened {seen.length} of {body.pins.length} pins.
          </p>
        </section>

        {fact && (
          <aside className="flex gap-3 rounded-md bg-brand-wash p-4">
            <Sparkles size={18} aria-hidden className="mt-0.5 shrink-0 text-brand-ink" />
            <div className="space-y-1">
              <p className={LABEL}>Good to know</p>
              <p>
                <Gloss id="fact" text={fact} />
              </p>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
