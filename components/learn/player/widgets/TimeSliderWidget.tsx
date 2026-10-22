"use client";

import { useId, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { German } from "@/components/learn/German";
import { cn } from "@/lib/utils";
import type { WidgetProps } from "../explore-widgets";

function formatHour(hour: number): string {
  const whole = Math.floor(hour);
  const minutes = Math.round((hour - whole) * 60);
  return `${whole}:${String(minutes).padStart(2, "0")}`;
}

/** Drag a time of day and see which greeting fits. Sun by day, moon after 8 pm. */
export function TimeSliderWidget({ body, stepId, ctx }: WidgetProps<"timeSlider">) {
  const sliderId = useId();
  const [hour, setHour] = useState(() => Math.min(Math.max(8, body.from), body.to));
  const active = body.bands.find((band) => hour < band.until) ?? body.bands[body.bands.length - 1];
  const isNight = hour >= 20;
  const Icon = isNight ? Moon : Sun;

  return (
    <div className="space-y-5">
      <div className="space-y-2 rounded-lg border border-line bg-surface p-5">
        <p className="flex items-center gap-2 text-sm font-semibold text-ink-2">
          <Icon size={18} aria-hidden />
          <output htmlFor={sliderId}>{formatHour(hour)}</output>
        </p>
        <p className="text-title-lg">
          <German>{active.de}</German>
        </p>
        <p className="font-semibold">{active.when}</p>
        <p className="text-ink-2">{active.note}</p>
      </div>

      <div className="space-y-1">
        <label htmlFor={sliderId} className="text-sm font-semibold">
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
            aria-valuetext={`${formatHour(hour)}, ${active.de}`}
            onChange={(event) => {
              setHour(Number(event.target.value));
              ctx.dispatch({ type: "explore", stepId, itemId: "slider" });
            }}
            className="h-2 w-full cursor-pointer accent-brand focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
          />
        </div>
        <div className="flex justify-between text-sm text-ink-2">
          <span>{formatHour(body.from)}</span>
          <span>{formatHour(body.to)}</span>
        </div>
      </div>

      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-3">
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
              <German className={cn("block", isActive ? "font-extrabold" : "font-semibold")}>{band.de}</German>
              <span className="text-sm text-ink-2">{band.when}</span>
              {isActive && <span className="ml-2 text-sm font-bold text-brand-ink">Fits now</span>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
