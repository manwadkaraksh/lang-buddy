"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import type { ModuleView } from "@/lib/learn/course-view";
import { cn } from "@/lib/utils";
import { moduleSummary } from "./ModuleList";

const ARROW =
  "grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink hover:bg-secondary/50 disabled:cursor-not-allowed disabled:text-ink-2 disabled:opacity-50";

/** Below the wide layout the module list becomes this: previous and next arrows around a dropdown of all the modules. */
export function ModuleDropdown({ modules, current, onChoose }: { modules: ModuleView[]; current: ModuleView; onChoose: (module: ModuleView) => void }) {
  const index = modules.findIndex((module) => module.id === current.id);
  const go = (to: number) => modules[to] && onChoose(modules[to]);

  return (
    <div className="flex items-center gap-2 lg:col-span-2 min-[1300px]:hidden">
      <button type="button" aria-label="Previous module" disabled={index <= 0} onClick={() => go(index - 1)} className={cn(ARROW, FOCUS_RING)}>
        <ChevronLeft size={18} aria-hidden />
      </button>
      <SelectPrimitive.Root value={current.id} onValueChange={(id) => onChoose(modules.find((module) => module.id === id) ?? current)}>
        <SelectPrimitive.Trigger
          aria-label="Choose a module"
          className="flex min-h-12 min-w-0 flex-1 items-center justify-between gap-3 rounded-lg border border-line bg-surface px-4 py-2 text-left focus-visible:outline-none focus-visible:border-ring data-[state=open]:border-ring"
        >
          <span className="min-w-0">
            <span className={`${LABEL} block`}>
              Module {current.number} of {modules.length} · {current.shortTitle}
            </span>
            <span className="block font-bold leading-snug">{current.title}</span>
          </span>
          <SelectPrimitive.Icon asChild>
            <ChevronDown size={18} aria-hidden className="shrink-0 text-ink-2" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            collisionPadding={12}
            className="z-[70] max-h-[min(24rem,var(--radix-select-content-available-height))] w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-line bg-surface text-ink shadow-lg motion-safe:data-[state=open]:animate-in motion-safe:data-[state=open]:fade-in-0 motion-safe:data-[state=open]:duration-200"
          >
            <SelectPrimitive.Viewport className="p-1.5">
              {modules.map((module) => (
                <SelectPrimitive.Item
                  key={module.id}
                  value={module.id}
                  className="relative flex min-h-11 cursor-pointer select-none flex-col justify-center rounded-sm py-2 pl-3 pr-9 outline-none data-[highlighted]:bg-brand-wash"
                >
                  <SelectPrimitive.ItemText>
                    {module.number}. {module.title}
                  </SelectPrimitive.ItemText>
                  <span className="text-xs text-ink-2">{moduleSummary(module)}</span>
                  <SelectPrimitive.ItemIndicator className="absolute right-3 top-3 text-brand-ink">
                    <Check size={16} aria-hidden />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      <button type="button" aria-label="Next module" disabled={index >= modules.length - 1} onClick={() => go(index + 1)} className={cn(ARROW, FOCUS_RING)}>
        <ChevronRight size={18} aria-hidden />
      </button>
    </div>
  );
}
