import { Button } from "@/components/ui/button";
import type { TopicAvailability } from "@/lib/quiz/targets";
import { cn } from "@/lib/utils";

/** One topic in the Practice grid. A topic that cannot be practised yet says why, in words. */
export function QuizTopicCard({
  topic,
  description,
  source,
  availability,
  className,
  onPractise,
}: {
  topic: string;
  description: string;
  source: "From your words" | "From notes";
  availability: TopicAvailability;
  className?: string;
  onPractise: () => void;
}) {
  const describedBy = `topic-${topic.replace(/\s/g, "-")}`;
  return (
    <li className={cn("flex flex-col gap-3 rounded-md border border-line p-4", className)}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-semibold">{topic}</h3>
        <span className="text-sm text-ink-2">{source}</span>
      </div>
      <p id={describedBy} className="flex-1 text-ink-2">
        {availability.available ? description : availability.reason}
      </p>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={!availability.available}
        aria-describedby={describedBy}
        onClick={onPractise}
      >
        Practise<span className="sr-only"> {topic}</span>
      </Button>
    </li>
  );
}
