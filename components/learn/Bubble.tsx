import type { Line } from "@/lib/content/schema";
import { cn } from "@/lib/utils";
import { Avatar } from "./Avatar";
import { isAvatarWho } from "./avatar/avatar-types";
import { German } from "./German";
import { speakerOfLine } from "@/lib/audio/speaker";
import { ListenButton, PAIRED_ICON_WIDTH } from "@/components/ListenButton";
import { SayItButton, SayItPanel } from "@/components/SayIt";
import { useSayIt } from "@/hooks/use-say-it";
import { lessonIdFromItemId } from "@/lib/content/lesson-id";

/**
 * One spoken line as a chat bubble: speaker, German, a listen button and (optionally) the English underneath.
 * `showAvatar` adds the speaker's avatar with the line's mood (a walk-on gets a generic face); the narrator has none. The scene already shows the
 * speakers, so the dialogue leaves it off.
 */
export function Bubble({
  line,
  speaker,
  side,
  showEnglish,
  showAvatar = false,
  isMistake = false,
  className,
  style,
}: {
  line: Line;
  speaker: string;
  side: "left" | "right";
  showEnglish: boolean;
  showAvatar?: boolean;
  /** A slip (the "said" line of a Watch out, or a scene line marked `mistake`): shown, but never voiced or offered for Say it, so nobody learns it by ear. */
  isMistake?: boolean;
  className?: string;
  style?: React.CSSProperties;
}) {
  const sayIt = useSayIt(line.de, lessonIdFromItemId(line.id));
  const isSilent = isMistake || line.mistake === true;
  return (
    <li style={style} className={cn("flex items-end gap-2", side === "right" && "flex-row-reverse", className)}>
      {showAvatar && isAvatarWho(line.who) && <Avatar who={line.who} mood={line.mood} size={40} decorative />}
      {showAvatar && line.who === "extra" && <Avatar who="extra" look={line.look} mood={line.mood} size={40} decorative />}
      <div className={cn("flex min-w-0 flex-col gap-1", side === "right" ? "items-end" : "items-start")}>
        <span className="text-sm font-semibold text-ink-2">{speaker}</span>
        <div
          className={cn(
            "max-w-[min(100%,26rem)] rounded-md border px-4 py-3",
            side === "right" ? "border-transparent bg-brand-wash" : "border-line bg-surface",
          )}
        >
          {line.stage && <p className="text-sm italic text-ink-2">{line.stage}</p>}
          <div className="flex items-center gap-1">
            <German className="text-german" tappable={!isSilent}>{line.de}</German>
            {!isSilent && (
              <span className="flex shrink-0">
                <ListenButton request={{ text: line.de, ...speakerOfLine(line) }} label={line.de} className={cn("text-ink-2", PAIRED_ICON_WIDTH)} />
                <SayItButton sayIt={sayIt} label={line.de} className={cn("text-ink-2", PAIRED_ICON_WIDTH)} />
              </span>
            )}
          </div>
          {line.mistake === true && <p className="text-sm font-semibold text-ink-2">A slip: not a sentence to copy.</p>}
          {showEnglish && <p className="text-sm text-ink-2">{line.en}</p>}
        </div>
        <div className="w-[min(100%,26rem)]">
          <SayItPanel sayIt={sayIt} text={line.de} />
        </div>
      </div>
    </li>
  );
}
