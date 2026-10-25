"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronRight, Circle, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { FirstWeekItem } from "@/lib/onboarding/first-week";
import { cn } from "@/lib/utils";

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

const EVENT = "first-week-hidden";

/** Hiding the card is a per-browser convenience, so it lives in local storage, which may be missing or blocked. */
function storageKey(userId: string) {
  return `lb-first-week-hidden-${userId}`;
}

function readHidden(userId: string): boolean {
  try {
    return window.localStorage.getItem(storageKey(userId)) === "1";
  } catch {
    return false;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

/**
 * "Your first week": the four things a new learner can try, each a real link, ticked from what they have done (PRD 8.15).
 * Done is shown with a check icon and the words "Done", not by colour alone. "Hide" removes the card in this browser.
 */
export function FirstWeekCard({ items, userId }: { items: FirstWeekItem[]; userId: string }) {
  const isHidden = useSyncExternalStore(
    subscribe,
    () => readHidden(userId),
    () => false,
  );
  if (isHidden) return null;

  const doneCount = items.filter((item) => item.isDone).length;

  function hide() {
    try {
      window.localStorage.setItem(storageKey(userId), "1");
    } catch {
      // Without storage the card simply stays until the four things are done.
    }
    window.dispatchEvent(new Event(EVENT));
  }

  return (
    <section aria-labelledby="first-week" className="space-y-3 rounded-lg border border-line bg-surface p-5 md:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h2 id="first-week" className={LABEL}>
            Your first week
          </h2>
          <p className="text-title">Four things to try</p>
        </div>
        <p className="shrink-0 pt-0.5 text-sm text-ink-2">{doneCount} of {items.length} done</p>
      </div>
      <ul className="divide-y divide-line">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className="-mx-2 flex min-h-11 items-center gap-3 rounded-md px-2 py-3 hover:bg-secondary/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              {item.isDone ? (
                <CircleCheck aria-hidden className="size-6 shrink-0 text-brand-ink" />
              ) : (
                <Circle aria-hidden className="size-6 shrink-0 text-ink-2" />
              )}
              <span className="min-w-0 flex-1">
                <span className={cn("block font-semibold", item.isDone && "text-ink-2")}>
                  <span className="sr-only">{item.isDone ? "Done: " : "To do: "}</span>
                  {item.label}
                </span>
                {!item.isDone && <span className="block text-sm text-ink-2">{item.hint}</span>}
              </span>
              <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-2" />
            </Link>
          </li>
        ))}
      </ul>
      <Button type="button" variant="ghost" size="sm" onClick={hide}>
        Hide this for now
      </Button>
    </section>
  );
}
