import { Avatar } from "@/components/learn/Avatar";
import type { AvatarWho, Mood } from "@/components/learn/avatar/avatar-types";

/** A cast member beside what they say: German in bold, the English smaller underneath. The avatar is decoration; the words are the content. */
export function SpeechBubble({ who, mood = "happy", german, english }: { who: AvatarWho; mood?: Mood; german: string; english: string }) {
  return (
    <div className="flex items-end gap-3">
      <span className="shrink-0 rounded-full bg-surface p-1">
        <Avatar who={who} mood={mood} size={64} decorative />
      </span>
      <div className="min-w-0 rounded-[1.75rem] rounded-bl-[0.5rem] bg-surface px-5 py-4">
        <p lang="de" className="break-words text-lg font-extrabold leading-snug tracking-tight">
          {german}
        </p>
        <p className="break-words text-sm text-ink-2">{english}</p>
      </div>
    </div>
  );
}
