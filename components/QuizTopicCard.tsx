import { ArrowRight } from "lucide-react";
import type { TopicAvailability } from "@/lib/quiz/targets";
import { cn } from "@/lib/utils";
import { topicName } from "@/lib/notes/config";

/**
 * One topic in the Practice grid, and the whole card is the button: it gets a green edge and tint on hover and the arrow moves,
 * so it is clear it can be pressed. A topic that cannot be practiced yet is a plain muted card that says why, in words.
 */
export function QuizTopicCard({
  topic,
  description,
  source,
  availability,
  className,
  onPractice,
}: {
  topic: string;
  description: string;
  source: string;
  availability: TopicAvailability;
  className?: string;
  onPractice: () => void;
}) {
  const body = (
    <>
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span className="font-semibold">{topicName(topic)}</span>
        <span className="text-sm text-ink-2">{source}</span>
      </span>
      <span className="block flex-1 text-ink-2">{availability.available ? description : availability.reason}</span>
    </>
  );

  if (!availability.available) {
    return (
      <li className={cn("flex", className)}>
        <div className="flex w-full flex-col gap-3 rounded-md border border-line bg-secondary/30 p-4 text-left">
          <span className="sr-only">Not available yet: </span>
          {body}
        </div>
      </li>
    );
  }

  return (
    <li className={cn("flex", className)}>
      <button
        type="button"
        onClick={onPractice}
        aria-label={`Practice ${topicName(topic)}. ${source}. ${description}`}
        className="group flex min-h-11 w-full cursor-pointer flex-col gap-3 rounded-md border border-line bg-surface p-4 text-left transition-[border-color,background-color,box-shadow] duration-200 ease-out hover:border-brand hover:bg-brand-wash hover:shadow-sm focus-visible:border-ring focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring motion-reduce:transition-none"
      >
        {body}
        <span aria-hidden className="flex items-center gap-1 text-sm font-semibold text-brand-ink">
          Practice
          <ArrowRight size={16} className="transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0" />
        </span>
      </button>
    </li>
  );
}
