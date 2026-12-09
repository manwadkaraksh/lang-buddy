"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { useState, useTransition } from "react";
import { chooseLevel } from "@/app/(app)/learn/actions";
import type { LevelOption } from "@/lib/learn/learner-level";

// Joined as plain strings: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const PILL = "rounded-full bg-brand-wash px-3 py-1 text-label uppercase text-brand-ink";

const progressText = (option: LevelOption) => (option.completed === 0 ? "Not started" : `${option.completed} of ${option.total} done`);

/**
 * The level pill on Learn ("A1 · Beginner"). With more than one open level it is a menu: one row per level with the learner's
 * progress in it, so it grows with B1, B2 ... without a new design. Choosing a level saves it on the profile and the page reloads
 * that course. With a single open level it stays a plain label, so there is no menu with nothing to choose.
 */
export function LevelMenu({ current, options }: { current: LevelOption; options: LevelOption[] }) {
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  if (options.length < 2) {
    return (
      <span className={PILL}>
        {current.code} · {current.name}
      </span>
    );
  }

  const choose = (id: string) => {
    if (id === current.id) return;
    setFailed(false);
    startTransition(async () => {
      const result = await chooseLevel(id);
      if (!result.ok) setFailed(true);
    });
  };

  return (
    <div className="flex items-center gap-2">
      <SelectPrimitive.Root value={current.id} onValueChange={choose} disabled={pending}>
        <SelectPrimitive.Trigger
          aria-label={`Level: ${current.code} ${current.name}. Choose a level`}
          aria-busy={pending}
          className="group inline-flex min-h-11 items-center rounded-full focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-wait"
        >
          <span className={`${PILL} inline-flex items-center gap-1.5 group-hover:bg-brand-wash/70 group-disabled:opacity-70`}>
            <SelectPrimitive.Value>
              {current.code} · {current.name}
            </SelectPrimitive.Value>
            <SelectPrimitive.Icon asChild>
              <ChevronDown size={14} aria-hidden className="shrink-0" />
            </SelectPrimitive.Icon>
          </span>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            collisionPadding={12}
            className="z-[70] max-h-[min(24rem,var(--radix-select-content-available-height))] min-w-[16rem] overflow-hidden rounded-md border border-line bg-surface text-ink shadow-lg motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:duration-200"
          >
            <SelectPrimitive.Viewport className="p-1.5">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.id}
                  value={option.id}
                  className="relative flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-sm py-2 pl-3 pr-9 outline-none data-[highlighted]:bg-brand-wash"
                >
                  <span className="w-7 shrink-0 font-bold">{option.code}</span>
                  <SelectPrimitive.ItemText>{option.name}</SelectPrimitive.ItemText>
                  <span className="ml-auto pl-3 text-xs text-ink-2">{progressText(option)}</span>
                  <SelectPrimitive.ItemIndicator className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-ink">
                    <Check size={16} aria-hidden />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      <span role="status" aria-live="polite" className="text-sm text-ink-2">
        {failed ? "Couldn't change the level. Try again." : ""}
      </span>
    </div>
  );
}
