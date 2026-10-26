import "@/components/learn/learn.css"; // the avatar colours
import { Avatar } from "@/components/learn/Avatar";
import { cn } from "@/lib/utils";
import type { SceneLine } from "@/lib/auth/scene-lines";

/**
 * A cast member welcoming the learner on the sign-in screen: their face, name and role, then the German line in large type and
 * the English under it. "card" sits above the form on a phone; "panel" fills the dark side on a desktop. The face is decoration;
 * the name and role are the same words beside it.
 */
export function WelcomeLine({ line, variant }: { line: SceneLine; variant: "card" | "panel" }) {
  const isPanel = variant === "panel";
  return (
    <figure className={cn(!isPanel && "rounded-lg border border-line bg-surface p-4")}>
      <figcaption className="flex items-center gap-3">
        <span className={cn("shrink-0 rounded-full", isPanel ? "bg-background p-1" : "bg-brand-wash p-0.5")}>
          <Avatar who={line.who} mood="happy" size={isPanel ? 48 : 40} decorative />
        </span>
        <span className="min-w-0">
          <span className="block text-label uppercase">{line.speaker}</span>
          <span className={cn("block text-sm", isPanel ? "opacity-70" : "text-ink-2")}>{line.role}</span>
        </span>
      </figcaption>
      <blockquote lang="de" className={cn("mt-4 font-german leading-snug", isPanel ? "text-4xl" : "text-xl font-semibold")}>
        {line.german}
      </blockquote>
      <p className={cn("mt-1", isPanel ? "opacity-70 md:mt-2 md:text-lg" : "text-sm text-ink-2")}>{line.english}</p>
    </figure>
  );
}
