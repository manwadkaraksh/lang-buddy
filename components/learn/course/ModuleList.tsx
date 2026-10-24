import { Check, Lock } from "lucide-react";
import { FOCUS_RING, LABEL } from "@/components/learn/styles";
import type { ModuleView } from "@/lib/learn/course-view";
import { cn } from "@/lib/utils";
import { moduleCounts } from "./course-helpers";

/** What sits under a module's name: how far along it is, or that it comes later. */
export function moduleSummary(module: ModuleView): string {
  const { mains, mainsDone } = moduleCounts(module);
  if (module.isComplete) return `All ${mains} done`;
  if (module.status === "later") return `${mains} lessons · Later`;
  return `${mainsDone} of ${mains} done`;
}

/** The vertical module list on wide screens (the dropdown replaces it below that). */
export function ModuleList({ modules, currentId, onChoose }: { modules: ModuleView[]; currentId: string; onChoose: (module: ModuleView) => void }) {
  return (
    <nav aria-labelledby="modules-heading" className="hidden rounded-lg border border-line bg-surface p-3 min-[1300px]:block">
      <h2 id="modules-heading" className={`${LABEL} px-2 pb-2 pt-1`}>
        Modules
      </h2>
      <ul className="space-y-1">
        {modules.map((item) => {
          const selected = item.id === currentId;
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-current={selected ? "true" : undefined}
                onClick={() => onChoose(item)}
                className={cn("flex w-full items-center gap-3 rounded-md px-2 py-2.5 text-left", selected ? "bg-brand-wash" : "hover:bg-secondary/50", FOCUS_RING)}
              >
                <span
                  aria-hidden
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-full text-sm font-bold",
                    item.status === "later" ? "bg-secondary text-ink-2" : item.isComplete ? "border-2 border-brand bg-brand-wash text-brand-ink" : "border-2 border-brand text-brand-ink",
                  )}
                >
                  {item.status === "later" ? <Lock size={14} /> : item.isComplete ? <Check size={14} /> : item.number}
                </span>
                <span className="min-w-0">
                  <span className={cn("block text-sm font-bold leading-snug", item.status === "later" && !selected && "text-ink-2")}>
                    <span className="sr-only">Module {item.number}: </span>
                    {item.title}
                  </span>
                  <span className="block text-xs text-ink-2">{moduleSummary(item)}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
