import { Avatar } from "@/components/learn/Avatar";
import { PreviewPanel } from "./PreviewPanel";
import { SpeechBubble } from "./SpeechBubble";

const OTHERS = ["jonas", "schulz", "ozturk", "lena", "sophie"] as const;

/** Step 1: Maya greets the learner by the name they are typing, so the question has an answer to look forward to. */
export function MeetPanel({ name }: { name: string }) {
  const first = name.trim();
  return (
    <PreviewPanel label="Meet the people you'll learn with">
      <SpeechBubble
        who="maya"
        german={first ? `Hallo, ${first}! Ich bin Maya.` : "Hallo! Ich bin Maya."}
        english={first ? `Hi, ${first}! I'm Maya.` : "Hi! I'm Maya."}
      />
      <div className="hidden space-y-3 lg:block">
        <div className="flex gap-2" aria-hidden>
          {OTHERS.map((who) => (
            <span key={who} className="rounded-full bg-surface p-0.5">
              <Avatar who={who} size={40} decorative />
            </span>
          ))}
        </div>
        <p className="max-w-xs text-sm text-ink-2">
          Maya has just moved to Berlin. You&apos;ll follow her first months with her flatmate, her neighbours, her colleague and her sister.
        </p>
      </div>
    </PreviewPanel>
  );
}
