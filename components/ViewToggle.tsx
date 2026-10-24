"use client";

import { LayoutGrid, List } from "lucide-react";
import { cn } from "@/lib/utils";

export type ViewMode = "cards" | "list";
export const VIEW_MODES: readonly ViewMode[] = ["cards", "list"];

const OPTIONS: { value: ViewMode; label: string; Icon: typeof List }[] = [
  { value: "cards", label: "Card view", Icon: LayoutGrid },
  { value: "list", label: "List view", Icon: List },
];

/** Cards or a compact list: two icon buttons, each with a label for screen readers. The choice is kept on this device. */
export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (value: ViewMode) => void }) {
  return (
    <div role="group" aria-label="How to show the list" className="inline-flex rounded-full border border-line bg-surface p-1">
      {OPTIONS.map(({ value: option, label, Icon }) => (
        <button
          key={option}
          type="button"
          aria-pressed={value === option}
          aria-label={label}
          title={label}
          onClick={() => onChange(option)}
          className={cn(
            "grid size-11 place-items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
            value === option ? "bg-brand-wash text-brand-ink" : "text-ink-2 hover:bg-accent",
          )}
        >
          <Icon aria-hidden size={18} />
        </button>
      ))}
    </div>
  );
}
