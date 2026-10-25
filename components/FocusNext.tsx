import Link from "next/link";
import { Button } from "@/components/ui/button";
import { isPractiseTopic, type PractiseTopic, type TopicAvailability } from "@/lib/quiz/targets";

export type WeakTopicRow = { topic: string; insight: string };

// Joined as a plain string: twMerge (inside cn) would drop the custom text-label size when a colour follows it.
const LABEL = "text-label uppercase text-ink-2";

/**
 * "Focus next": the learner's weak topics, each with a kind sentence and a way to practise it. Shared by Practice
 * (a button that starts the quiz) and Progress (a link to the start card), so both sound and look the same.
 * A practisable topic that is blocked for now says so instead of offering a button.
 */
export function FocusNext({
  weakTopics,
  availability,
  action,
  speakingHref,
  footer,
}: {
  weakTopics: WeakTopicRow[];
  availability: Record<PractiseTopic, TopicAvailability>;
  action: (topic: PractiseTopic) => React.ReactNode;
  /** Where Pronunciation can be practised (the Say it session). Without it, Pronunciation is left out: it would be a dead end. */
  speakingHref?: string;
  /** An optional link row under the list, inside the card. */
  footer?: React.ReactNode;
}) {
  // A topic with no practice at all is left out: it would be a dead end. Pronunciation is practised by saying sentences.
  const isPronunciation = (topic: string) => topic === "Pronunciation" && speakingHref !== undefined;
  const topics = weakTopics.filter(({ topic }) => isPractiseTopic(topic) || isPronunciation(topic));
  if (topics.length === 0) return null;
  return (
    <section aria-labelledby="focus-next" className="rounded-lg border border-line bg-surface p-5 md:p-6">
      <h2 id="focus-next" className={LABEL}>
        Focus next
      </h2>
      <ul className="mt-3 divide-y divide-line">
        {topics.map(({ topic, insight }) => {
          const canPractise = isPronunciation(topic) || (isPractiseTopic(topic) && availability[topic].available);
          return (
            <li key={topic} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0">
              <div className="min-w-0 flex-1 basis-60">
                <p className="font-semibold">{topic}</p>
                <p className="text-ink-2">{canPractise ? insight : `${insight} There is no practice for this one yet.`}</p>
              </div>
              {canPractise &&
                (isPronunciation(topic) ? (
                  <Button asChild variant="outline" size="sm">
                    <Link href={speakingHref as string}>
                      Say it<span className="sr-only"> for {topic}</span>
                    </Link>
                  </Button>
                ) : (
                  action(topic as PractiseTopic)
                ))}
            </li>
          );
        })}
      </ul>
      {footer && <div className="mt-3 border-t border-line pt-3">{footer}</div>}
    </section>
  );
}
