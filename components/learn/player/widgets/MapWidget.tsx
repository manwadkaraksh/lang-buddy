"use client";

import { useState } from "react";
import { MapPin } from "lucide-react";
import { Bubble } from "@/components/learn/Bubble";
import { German } from "@/components/learn/German";
import { FOCUS_RING } from "@/components/learn/styles";
import { cn } from "@/lib/utils";
import type { WidgetProps } from "../explore-widgets";

/** A stylised map with tappable pins; each pin shows the local hello, a detail and who says it. Not to scale. */
export function MapWidget({ body, stepId, ctx }: WidgetProps<"map">) {
  const { dispatch, state, speakerName } = ctx;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = body.pins.find((pin) => pin.id === selectedId);
  const seen = state.explored[stepId] ?? [];

  return (
    <div className="space-y-4">
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-line bg-secondary/40">
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">
          <path
            d="M35 10 L62 8 L80 20 L84 45 L74 60 L82 78 L55 82 L30 92 L18 80 L26 56 L20 34 Z"
            className="fill-surface stroke-line"
            strokeWidth="0.8"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {body.pins.map((pin) => (
          <button
            key={pin.id}
            type="button"
            aria-pressed={pin.id === selectedId}
            aria-label={`${pin.label}, ${pin.places}`}
            onClick={() => {
              setSelectedId(pin.id);
              dispatch({ type: "explore", stepId, itemId: pin.id });
            }}
            style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
            className={cn(
              "absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-md px-2 py-1 text-xs font-bold transition-colors duration-200 motion-reduce:transition-none sm:text-sm",
              FOCUS_RING,
              pin.id === selectedId ? "bg-brand-wash text-brand-ink" : "bg-surface/80 hover:bg-surface",
            )}
          >
            <MapPin size={20} aria-hidden className={seen.includes(pin.id) ? "fill-brand text-brand-ink" : "text-ink"} />
            <span aria-hidden className="text-center leading-tight">
              {pin.label}
            </span>
          </button>
        ))}
        <p className="absolute bottom-2 right-3 text-xs text-ink-2">Not to scale</p>
      </div>

      <section aria-label="About this place" className="rounded-lg border border-line bg-surface p-5">
        {selected ? (
          <div key={selected.id} className="lb-reply space-y-3">
            <p className="text-sm text-ink-2">
              {selected.label} · {selected.places}
            </p>
            <p className="text-title">
              <German>{selected.hello}</German>
            </p>
            <p>{selected.detail}</p>
            {selected.line && (
              <ul>
                <Bubble line={selected.line} speaker={speakerName(selected.line.who)} side="left" showEnglish={state.showEnglish} showAvatar />
              </ul>
            )}
          </div>
        ) : (
          <p className="text-ink-2">Tap a pin to hear how people say hello there.</p>
        )}
        <p className="mt-4 text-sm text-ink-2">
          You&rsquo;ve opened {seen.length} of {body.pins.length} pins.
        </p>
      </section>
    </div>
  );
}
