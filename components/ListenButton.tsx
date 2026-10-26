"use client";

import { Loader2, Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSpeak, type SpeakRequest } from "@/hooks/use-speak";
import { cn } from "@/lib/utils";

/**
 * Width for a Listen and a Say it icon button that sit side by side: still 44 px tall, but 32 px wide, so the two icons are about 16 px
 * apart instead of 28 px (the 16 px icon is centred in a 44 px square). 32 px is above the 24 px minimum of WCAG 2.2 (2.5.8).
 */
export const PAIRED_ICON_WIDTH = "w-8";

/**
 * Plays a German text aloud. The text stays visible next to it, so audio is always optional. While a clip loads or plays
 * the same button stops it; only one clip plays at a time. A problem (no connection, the hourly limit) shows as a toast,
 * so the page keeps working.
 */
export function ListenButton({
  request,
  label,
  appearance = "icon",
  visibleLabel,
  className,
}: {
  request: SpeakRequest;
  /** What is being played, for the accessible name: "Listen to Guten Morgen". */
  label: string;
  /** "icon": icon only; "text": icon with the word Listen. */
  appearance?: "icon" | "text";
  /** In the "text" look, what to print beside the icon instead of "Listen" (a German word, say). */
  visibleLabel?: string;
  className?: string;
}) {
  const { status, toggle } = useSpeak(request);
  const isBusy = status !== "idle";
  const Icon = status === "loading" ? Loader2 : status === "playing" ? Square : Volume2;
  const icon = <Icon aria-hidden className={cn(status === "loading" && "motion-safe:animate-spin", status === "playing" && "fill-current")} />;
  const name = isBusy ? `Stop ${label}` : `Listen to ${label}`;

  if (appearance === "text") {
    return (
      <Button type="button" variant="ghost" size="sm" onClick={toggle} aria-label={name} className={className}>
        {icon}{" "}
        {isBusy ? (
          "Stop"
        ) : visibleLabel ? (
          <span lang="de" className="font-german text-german">
            {visibleLabel}
          </span>
        ) : (
          "Listen"
        )}
      </Button>
    );
  }
  return (
    <Button type="button" variant="ghost" size="icon" onClick={toggle} aria-label={name} className={className}>
      {icon}
    </Button>
  );
}
