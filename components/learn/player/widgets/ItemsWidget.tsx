"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Gloss } from "@/components/learn/GlossaryText";
import { Bubble } from "@/components/learn/Bubble";
import { ListenButton } from "@/components/ListenButton";
import { SayItButton, SayItPanel } from "@/components/SayIt";
import { useSayIt } from "@/hooks/use-say-it";
import { lessonIdFromItemId } from "@/lib/content/lesson-id";
import { German } from "@/components/learn/German";
import { FOCUS_RING } from "@/components/learn/styles";
import { cn } from "@/lib/utils";
import type { WidgetProps } from "../explore-widgets";

/** The generic tap-to-reveal list: each item opens to show its detail and, optionally, a line someone says. */
export function ItemsWidget({ body, stepId, ctx }: WidgetProps<"items">) {
  const { dispatch, state, speakerLabel } = ctx;
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <ul className="space-y-3">
      {body.items.map((item) => {
        const isOpen = item.id === openId;
        return (
          <li key={item.id} className="rounded-lg border border-line bg-surface">
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={`${item.id}-detail`}
              onClick={() => {
                setOpenId(isOpen ? null : item.id);
                dispatch({ type: "explore", stepId, itemId: item.id });
              }}
              className={cn("flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-5 py-4 text-left", FOCUS_RING)}
            >
              <span className="min-w-0">
                <span className="block text-sm text-ink-2">{item.label}</span>
                <German className="text-german">{item.de}</German>
              </span>
              <ChevronDown size={18} aria-hidden className={cn("shrink-0 transition-transform duration-200 motion-reduce:transition-none", isOpen && "rotate-180")} />
            </button>
            {isOpen && (
              <div id={`${item.id}-detail`} className="lb-reply space-y-3 px-5 pb-5">
                <p>
                  <Gloss id={`item:${item.id}`} text={item.detail} />
                </p>
                {item.listen && <ListenAndSay text={item.de} who={item.who ?? "narrator"} lessonId={lessonIdFromItemId(item.id)} />}
                {item.line && (
                  <ul>
                    <Bubble line={item.line} speaker={speakerLabel(item.line)} side="left" showEnglish={state.showEnglish} showAvatar />
                  </ul>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Listen, then say it yourself: the two buttons under an item that has a word or phrase to practice. */
function ListenAndSay({ text, who, lessonId }: { text: string; who: string; lessonId?: string }) {
  const sayIt = useSayIt(text, lessonId);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <ListenButton request={{ text, who }} label={text} appearance="text" className="min-h-11 border border-line px-4" />
        <SayItButton sayIt={sayIt} label={text} className="border border-line" />
      </div>
      <SayItPanel sayIt={sayIt} text={text} />
    </div>
  );
}
