"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { ArticlePill } from "@/components/ArticlePill";
import { ListenButton } from "@/components/ListenButton";
import { German } from "@/components/learn/German";
import { PhotoFigure } from "@/components/learn/PhotoFigure";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import type { Picture } from "@/lib/content/picture-schema";
import type { Hotspot } from "@/lib/content/schema";
import { cn } from "@/lib/utils";

const spotWord = (spot: Hotspot) => (spot.article ? `${spot.article} ${spot.de}` : spot.de);

/**
 * A real photo with numbered spots to tap (Bild beschreiben). A spot opens its word under the photo, never on top of it, so the
 * picture stays visible: the article pill, the German, the English and a Listen button. The spots are buttons in reading order,
 * named by number until opened, so the photo is a little game of finding the words. `seen` and `onOpen` let the player keep
 * which spots were opened, like the map's pins; the word is announced through the player's one live region.
 */
export function PhotoHotspots({ picture, spots, seen, onOpen, announce }: { picture: Picture; spots: Hotspot[]; seen: string[]; onOpen: (spotId: string) => void; announce?: (message: string) => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const open = spots.find((spot) => spot.id === openId) ?? null;
  const openedCount = spots.filter((spot) => seen.includes(spot.id)).length;

  return (
    <div className="space-y-3">
      <PhotoFigure picture={picture}>
        <ul aria-label="Spots on the photo">
          {spots.map((spot, index) => {
            const isOpen = spot.id === openId;
            const isSeen = seen.includes(spot.id);
            return (
              <li key={spot.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${spot.x}%`, top: `${spot.y}%` }}>
                <button
                  type="button"
                  aria-pressed={isOpen}
                  aria-label={isSeen ? `Spot ${index + 1}: ${spotWord(spot)}` : `Spot ${index + 1}`}
                  onClick={() => {
                    setOpenId(spot.id);
                    onOpen(spot.id);
                    announce?.(`${spotWord(spot)}: ${spot.en}`);
                  }}
                  className={cn("group grid size-11 place-items-center rounded-full", FOCUS_RING)}
                >
                  <span
                    aria-hidden
                    className={cn(
                      "relative grid size-8 place-items-center rounded-full border-2 border-surface text-sm font-bold shadow-md transition-transform duration-200 motion-reduce:transition-none",
                      isOpen ? "scale-110 bg-brand text-brand-foreground" : "bg-surface text-ink group-hover:scale-110",
                    )}
                  >
                    {index + 1}
                    {isSeen && !isOpen && (
                      <span className="absolute -right-1.5 -top-1.5 grid size-4 place-items-center rounded-full bg-brand text-brand-foreground">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </PhotoFigure>

      <section aria-label="The word at this spot" className="min-h-[5.5rem] rounded-md border border-line bg-surface p-4">
        {open ? (
          <div key={open.id} className="lb-reply flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="flex flex-wrap items-center gap-2 text-german">
                {open.article && <ArticlePill article={open.article} />}
                <German>{open.de}</German>
              </p>
              <p className="text-ink-2">{open.en}</p>
            </div>
            <ListenButton request={{ text: spotWord(open) }} label={spotWord(open)} className="shrink-0 text-ink-2" />
          </div>
        ) : (
          <p className="text-ink-2">Tap a number on the photo to see the word for that thing.</p>
        )}
      </section>
      <p className={LABEL}>
        You&apos;ve opened {openedCount} of {spots.length}
      </p>
    </div>
  );
}
