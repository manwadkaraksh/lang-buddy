"use client";

import { useId, useState } from "react";
import { Moon } from "lucide-react";
import { Avatar } from "@/components/learn/Avatar";
import { German } from "@/components/learn/German";
import { Gloss } from "@/components/learn/GlossaryText";
import { ListenButton } from "@/components/ListenButton";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import { cn } from "@/lib/utils";
import type { WidgetProps } from "../explore-widgets";
import { SkyArc } from "./SkyArc";
import { formatClock, periodWord, presetsFor, skyPhase, type SkyPhase } from "./sky";

const SKY_BACKGROUND: Record<SkyPhase, string> = {
  dawn: "bg-sky-dawn",
  day: "bg-sky-day",
  dusk: "bg-sky-dusk",
  night: "bg-sky-night",
};

/**
 * Drag a time of day and see which greeting fits. Two parts that sit side by side from tablet width: the sky (an arc with
 * the sun or moon on it, the time, the slider and preset times) and the answer (who says it, the greeting and the three
 * greetings with when each is used). On a phone they stack, so the time and the greeting are both in view.
 */
export function TimeSliderWidget({ body, stepId, ctx, fact }: WidgetProps<"timeSlider">) {
  const sliderId = useId();
  const [hour, setHour] = useState(() => Math.min(Math.max(8, body.from), body.to));
  const active = body.bands.find((band) => hour < band.until) ?? body.bands[body.bands.length - 1];
  const phase = skyPhase(hour);
  const presets = presetsFor(body.bands, body.from, body.presets);
  const choose = (next: number) => {
    setHour(next);
    ctx.dispatch({ type: "explore", stepId, itemId: "slider" });
  };

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
      <section aria-label="Time of day" className={cn("space-y-4 rounded-lg border border-line p-5 transition-colors duration-300 motion-reduce:transition-none", SKY_BACKGROUND[phase])}>
        <SkyArc hour={hour} from={body.from} to={body.to} />
        <div className="flex items-end justify-between gap-3">
          <p className="text-[2.5rem] font-extrabold leading-none tracking-tight tabular-nums">
            <output htmlFor={sliderId}>{formatClock(hour)}</output>
          </p>
          <p className="pb-1 text-ink-2">{periodWord(hour)}</p>
        </div>
        <div className="space-y-1">
          <label htmlFor={sliderId} className="sr-only">
            Time of day
          </label>
          <div className="flex min-h-11 items-center">
            <input
              id={sliderId}
              type="range"
              min={body.from}
              max={body.to}
              step={0.25}
              value={hour}
              aria-valuetext={`${formatClock(hour)}, ${active.de}`}
              onChange={(event) => choose(Number(event.target.value))}
              className="h-2 w-full cursor-pointer accent-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
            />
          </div>
          <div className="flex justify-between text-sm text-ink-2">
            <span>{formatClock(body.from)}</span>
            <span>{formatClock(body.to)}</span>
          </div>
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Try a time">
          {presets.map((preset) => (
            <li key={`${preset.hour}-${preset.label}`}>
              <button
                type="button"
                aria-pressed={hour === preset.hour}
                onClick={() => choose(preset.hour)}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold transition-colors duration-200 motion-reduce:transition-none",
                  hour === preset.hour ? "border-brand bg-brand-wash text-brand-ink" : "border-line bg-surface hover:bg-secondary/50",
                  FOCUS_RING,
                )}
              >
                {formatClock(preset.hour)} {preset.label}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="space-y-4">
        <div className="flex items-center gap-3">
          {body.who && body.who !== "extra" && body.who !== "narrator" && <Avatar who={body.who} mood="happy" size={64} decorative className="shrink-0" />}
          <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg border border-line bg-surface px-4 py-3">
            <p className="text-title-lg" aria-live="polite">
              <German tappable>{active.de}</German>!
            </p>
            <ListenButton request={{ text: active.de, who: body.who ?? "narrator" }} label={active.de} className="text-ink-2" />
          </div>
        </div>

        <ul className="space-y-2">
          {body.bands.map((band) => {
            const isActive = band === active;
            return (
              <li
                key={band.de}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "rounded-md border p-3 transition-colors duration-200 motion-reduce:transition-none",
                  isActive ? "border-brand bg-brand-wash shadow-[inset_0_0_0_1px_hsl(var(--brand))]" : "border-line bg-surface",
                )}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <German className={cn("text-lg", isActive ? "font-extrabold" : "font-semibold")} tappable>{band.de}</German>
                  <span className="text-sm font-semibold">
                    {band.when}
                    {isActive && <span className="ml-2 font-bold text-brand-ink">· Fits now</span>}
                  </span>
                </div>
                <p className="text-sm text-ink-2">{band.note}</p>
              </li>
            );
          })}
        </ul>

        {fact && (
          <aside className="flex gap-3 rounded-md bg-brand-wash p-4">
            <Moon size={18} aria-hidden className="mt-0.5 shrink-0 text-brand-ink" />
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
