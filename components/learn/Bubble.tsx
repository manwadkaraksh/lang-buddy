import type { Line } from "@/lib/content/schema";
import { cn } from "@/lib/utils";
import { German } from "./German";
import { SpeakButton } from "./SpeakButton";

/** One spoken line as a chat bubble: speaker, German, a listen button and (optionally) the English underneath. */
export function Bubble({
  line,
  speaker,
  side,
  showEnglish,
  className,
  style,
}: {
  line: Line;
  speaker: string;
  side: "left" | "right";
  showEnglish: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <li style={style} className={cn("flex flex-col gap-1", side === "right" ? "items-end" : "items-start", className)}>
      <span className="text-sm font-semibold text-ink-2">{speaker}</span>
      <div
        className={cn(
          "max-w-[min(100%,26rem)] rounded-md border px-4 py-3",
          side === "right" ? "border-transparent bg-brand-wash" : "border-line bg-surface",
        )}
      >
        {line.stage && <p className="text-sm italic text-ink-2">{line.stage}</p>}
        <div className="flex items-center gap-1">
          <German className="text-german">{line.de}</German>
          <SpeakButton label={line.de} />
        </div>
        {showEnglish && <p className="text-sm text-ink-2">{line.en}</p>}
      </div>
    </li>
  );
}
